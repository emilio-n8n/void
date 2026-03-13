/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { createDecorator } from '../../../../platform/instantiation/common/instantiation.js';
import { Event } from '../../../../base/common/event.js';

export const IAutonomousAgentService = createDecorator<IAutonomousAgentService>('autonomousAgentService');
export const IAgentMemoryService = createDecorator<IAgentMemoryService>('agentMemoryService');

export type AgentStatus = 'idle' | 'observing' | 'planning' | 'acting' | 'reflecting' | 'completed' | 'failed';

export interface IAgentStep {
	id: string;
	thought: string;
	toolName: string;
	toolParams: any;
	status: 'pending' | 'running' | 'completed' | 'failed';
	result?: string;
}

export interface IAgentTask {
	id: string;
	instructions: string;
	steps: IAgentStep[];
	status: AgentStatus;
}

export interface IAgentMemory {
	shortTerm: {
		observations: string[];
		decisions: string[];
	};
	longTerm: {
		projectContext: string;
		pastTasks: { instructions: string; outcome: string }[];
	};
}

export interface IAutonomousAgentService {
	readonly _serviceBrand: undefined;
	readonly onDidChangeState: Event<void>;
	readonly task: IAgentTask | null;

	runTask(instructions: string): Promise<void>;
	abortTask(): void;
}

export interface IAgentMemoryService {
	readonly _serviceBrand: undefined;
	getMemory(): Promise<IAgentMemory>;
	updateShortTerm(observation: string, decision: string): Promise<void>;
	updateLongTerm(context: string): Promise<void>;
	resetMemory(): Promise<void>;
}
