/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { Disposable } from '../../../../base/common/lifecycle.js';
import { Emitter, Event } from '../../../../base/common/event.js';
import { registerSingleton, InstantiationType } from '../../../../platform/instantiation/common/extensions.js';
import { IAutonomousAgentService, IAgentMemoryService, IAgentTask, IAgentStep, AgentStatus } from '../common/autonomousAgentTypes.js';
import { ILLMMessageService } from '../common/sendLLMMessageService.js';
import { IToolsService } from './toolsService.js';
import { IVoidSettingsService } from '../common/voidSettingsService.js';
import { IWorkspaceContextService } from '../../../../platform/workspace/common/workspace.js';
import { IDirectoryStrService } from '../common/directoryStrService.js';
import { generateUuid } from '../../../../base/common/uuid.js';
import { BuiltinToolName } from '../common/toolsServiceTypes.js';

export class AutonomousAgentService extends Disposable implements IAutonomousAgentService {
	_serviceBrand: undefined;

	private readonly _onDidChangeState = new Emitter<void>();
	readonly onDidChangeState: Event<void> = this._onDidChangeState.event;

	private _task: IAgentTask | null = null;
	get task() { return this._task; }

	constructor(
		@ILLMMessageService private readonly llmMessageService: ILLMMessageService,
		@IAgentMemoryService private readonly memoryService: IAgentMemoryService,
		@IToolsService private readonly toolsService: IToolsService,
		@IVoidSettingsService private readonly settingsService: IVoidSettingsService,
		@IWorkspaceContextService private readonly workspaceContextService: IWorkspaceContextService,
		@IDirectoryStrService private readonly directoryStrService: IDirectoryStrService,
	) {
		super();
	}

	private _setState(status: AgentStatus, steps?: IAgentStep[]) {
		if (this._task) {
			this._task.status = status;
			if (steps) this._task.steps = steps;
			this._onDidChangeState.fire();
		}
	}

	async runTask(instructions: string): Promise<void> {
		this._task = {
			id: generateUuid(),
			instructions,
			steps: [],
			status: 'idle',
		};
		this._onDidChangeState.fire();

		let iterations = 0;
		const MAX_ITERATIONS = 15;

		try {
			while (this._task.status !== 'completed' && this._task.status !== 'failed') {
				if (iterations >= MAX_ITERATIONS) {
					console.error('Agent reached max iterations');
					this._setState('failed');
					break;
				}
				iterations++;

				const observation = await this.observe();
				const plan = await this.plan(observation);
				await this.act(plan);
				await this.reflect();
			}
		} catch (error) {
			console.error('Agent task failed', error);
			this._setState('failed');
		}
	}

	abortTask(): void {
		if (this._task) {
			this._setState('failed');
		}
	}

	private async observe(): Promise<string> {
		this._setState('observing');
		const memory = await this.memoryService.getMemory();
		const folders = this.workspaceContextService.getWorkspace().folders.map(f => f.uri.fsPath);
		const dirTree = await this.directoryStrService.getDirectoryStrTool(this.workspaceContextService.getWorkspace().folders[0]?.uri);

		const observation = `
Current Workspace Folders: ${folders.join(', ')}
Directory Structure:
${dirTree}

Memory:
Short-term: ${memory.shortTerm.observations.join('\n')}
Project Context: ${memory.longTerm.projectContext}
`;
		return observation;
	}

	private async plan(observation: string): Promise<IAgentStep[]> {
		this._setState('planning');

		const systemMessage = `You are an expert planning agent. Given the user's instructions and the current workspace observation, produce a list of steps to achieve the goal.
Each step should have a 'thought', 'toolName', and 'toolParams'.
Return the plan as a JSON array of steps.

Available tools: read_file, ls_dir, edit_file, rewrite_file, create_file_or_folder, delete_file_or_folder, run_command, git_ops, run_tests.

User Instructions: ${this._task?.instructions}
Observation: ${observation}

Return ONLY the JSON array.`;

		return new Promise((resolve, reject) => {
			this.llmMessageService.sendLLMMessage({
				messagesType: 'chatMessages',
				messages: [{ role: 'user', content: 'Generate plan' }],
				separateSystemMessage: systemMessage,
				chatMode: 'agent',
				modelSelection: this.settingsService.state.modelSelectionOfFeature['Chat'],
				onText: () => {},
				onFinalMessage: (params) => {
					try {
						// More robust JSON extraction
						let jsonText = params.fullText.trim();
						const jsonMatch = jsonText.match(/\[[\s\S]*\]/);
						if (jsonMatch) {
							jsonText = jsonMatch[0];
						}

						const plan = JSON.parse(jsonText);
						resolve(plan.map((s: any) => ({ ...s, id: generateUuid(), status: 'pending' })));
					} catch (e) {
						reject(new Error(`Failed to parse agent plan: ${e.message}. LLM output: ${params.fullText}`));
					}
				},
				onError: reject,
				onAbort: () => reject(new Error('Aborted')),
				logging: { loggingName: 'Agent Planning' }
			});
		});
	}

	private async act(steps: IAgentStep[]): Promise<void> {
		this._setState('acting', steps);
		for (const step of steps) {
			step.status = 'running';
			this._onDidChangeState.fire();
			try {
				const toolName = step.toolName as BuiltinToolName;
				const params = this.toolsService.validateParams[toolName](step.toolParams);
				const { result } = await this.toolsService.callTool[toolName](params as any);
				const toolResult = await result;
				step.result = this.toolsService.stringOfResult[toolName](params as any, toolResult as any);
				step.status = 'completed';
				await this.memoryService.updateShortTerm(step.thought, `Executed ${step.toolName}`);
			} catch (error) {
				step.status = 'failed';
				step.result = error.message;
				this._onDidChangeState.fire();
				throw error;
			}
			this._onDidChangeState.fire();
		}
	}

	private async reflect(): Promise<void> {
		this._setState('reflecting');

		const memory = await this.memoryService.getMemory();
		const systemMessage = `You are an expert supervisor agent. Given the user's instructions and the recent steps taken, determine if the task is completed or if more actions are needed.
User Instructions: ${this._task?.instructions}
Recent Observations: ${memory.shortTerm.observations.join('\n')}
Recent Decisions: ${memory.shortTerm.decisions.join('\n')}

Respond with 'COMPLETED' if the task is finished, or 'CONTINUE' if more steps are needed.`;

		return new Promise((resolve, reject) => {
			this.llmMessageService.sendLLMMessage({
				messagesType: 'chatMessages',
				messages: [{ role: 'user', content: 'Evaluate progress' }],
				separateSystemMessage: systemMessage,
				chatMode: 'agent',
				modelSelection: this.settingsService.state.modelSelectionOfFeature['Chat'],
				onText: () => {},
				onFinalMessage: (params) => {
					if (params.fullText.includes('COMPLETED')) {
						this._setState('completed');
					} else {
						this._setState('idle'); // Will loop again in runTask
					}
					resolve();
				},
				onError: reject,
				onAbort: () => reject(new Error('Aborted')),
				logging: { loggingName: 'Agent Reflection' }
			});
		});
	}
}

registerSingleton(IAutonomousAgentService, AutonomousAgentService, InstantiationType.Eager);
