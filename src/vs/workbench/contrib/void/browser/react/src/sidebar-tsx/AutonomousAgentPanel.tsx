/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import React, { useState, useCallback, useRef } from 'react';
import { useAccessor, useAgentTaskState } from '../util/services.js';
import { ButtonSubmit, ButtonStop, IconLoading } from './SidebarChat.js';
import { VoidInputBox2 } from '../util/inputs.js';
import { Check, X, ChevronRight, Play } from 'lucide-react';

export const AutonomousAgentPanel: React.FC = () => {
	const accessor = useAccessor();
	const agentService = accessor.get('IAutonomousAgentService');
	const task = useAgentTaskState();
	const [input, setInput] = useState('');
	const [isExpanded, setIsExpanded] = useState<Record<string, boolean>>({});

	const onSubmit = useCallback(() => {
		if (!input.trim()) return;
		agentService.runTask(input);
		setInput('');
	}, [input, agentService]);

	const onAbort = useCallback(() => {
		agentService.abortTask();
	}, [agentService]);

	const toggleStep = (stepId: string) => {
		setIsExpanded(prev => ({ ...prev, [stepId]: !prev[stepId] }));
	};

	return (
		<div className="flex flex-col h-full bg-void-bg-1 text-void-fg-1 overflow-hidden p-4">
			<h2 className="text-lg font-bold mb-4">Autonomous Agent</h2>

			{!task || task.status === 'idle' || task.status === 'completed' || task.status === 'failed' ? (
				<div className="flex flex-col gap-4">
					<div className="border border-void-border-1 rounded p-2 bg-void-bg-2">
						<VoidInputBox2
							className="min-h-[100px]"
							placeholder="Describe the task for the agent..."
							onChangeText={setInput}
							multiline={true}
						/>
						<div className="flex justify-end mt-2">
							<ButtonSubmit disabled={!input.trim()} onClick={onSubmit} />
						</div>
					</div>
				</div>
			) : (
				<div className="flex flex-col gap-4 overflow-y-auto">
					<div className="flex justify-between items-center bg-void-bg-3 p-2 rounded border border-void-border-2">
						<div className="flex items-center gap-2">
							<IconLoading className="text-void-fg-3" />
							<span className="font-semibold capitalize">{task.status}...</span>
						</div>
						<ButtonStop onClick={onAbort} />
					</div>

					<div className="flex flex-col gap-2">
						<h3 className="text-sm font-semibold text-void-fg-3 uppercase tracking-wider">Plan</h3>
						{task.steps.map((step, i) => (
							<div key={step.id} className="border border-void-border-3 rounded bg-void-bg-2 overflow-hidden">
								<div
									className="flex items-center p-2 cursor-pointer hover:bg-void-bg-3 gap-2"
									onClick={() => toggleStep(step.id)}
								>
									{step.status === 'completed' && <Check size={14} className="text-green-500" />}
									{step.status === 'failed' && <X size={14} className="text-red-500" />}
									{step.status === 'running' && <IconLoading className="text-blue-500" />}
									{step.status === 'pending' && <Play size={14} className="text-void-fg-4" />}

									<span className={`text-xs flex-grow truncate ${step.status === 'pending' ? 'text-void-fg-4' : ''}`}>
										{step.thought}
									</span>
									<ChevronRight size={14} className={`transform transition-transform ${isExpanded[step.id] ? 'rotate-90' : ''}`} />
								</div>

								{isExpanded[step.id] && (
									<div className="p-2 text-[10px] bg-void-bg-1 border-t border-void-border-3">
										<div className="mb-1"><span className="text-void-fg-4 font-bold">Tool:</span> {step.toolName}</div>
										<div className="mb-1"><span className="text-void-fg-4 font-bold">Params:</span> <pre className="whitespace-pre-wrap">{JSON.stringify(step.toolParams, null, 2)}</pre></div>
										{step.result && (
											<div><span className="text-void-fg-4 font-bold">Result:</span> <pre className="whitespace-pre-wrap max-h-40 overflow-y-auto">{step.result}</pre></div>
										)}
									</div>
								)}
							</div>
						))}
					</div>
				</div>
			)}

			{task?.status === 'completed' && (
				<div className="mt-4 p-2 bg-green-900/20 border border-green-500/50 rounded text-green-200 text-xs">
					Task completed successfully!
				</div>
			)}

			{task?.status === 'failed' && (
				<div className="mt-4 p-2 bg-red-900/20 border border-red-500/50 rounded text-red-200 text-xs">
					Task failed. Check the logs for details.
				</div>
			)}
		</div>
	);
};
