/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { Disposable } from '../../../../base/common/lifecycle.js';
import { IStorageService, StorageScope, StorageTarget } from '../../../../platform/storage/common/storage.js';
import { registerSingleton, InstantiationType } from '../../../../platform/instantiation/common/extensions.js';
import { IAgentMemory, IAgentMemoryService } from '../common/autonomousAgentTypes.js';
import { AGENT_MEMORY_STORAGE_KEY } from '../common/storageKeys.js';

export class AgentMemoryService extends Disposable implements IAgentMemoryService {
	_serviceBrand: undefined;

	private memory: IAgentMemory;

	constructor(
		@IStorageService private readonly storageService: IStorageService,
	) {
		super();
		this.memory = this._loadMemory();
	}

	private _loadMemory(): IAgentMemory {
		const stored = this.storageService.get(AGENT_MEMORY_STORAGE_KEY, StorageScope.WORKSPACE);
		if (stored) {
			try {
				return JSON.parse(stored);
			} catch (e) {
				console.error('Failed to parse agent memory', e);
			}
		}
		return {
			shortTerm: {
				observations: [],
				decisions: [],
			},
			longTerm: {
				projectContext: '',
				pastTasks: [],
			},
		};
	}

	private _saveMemory(): void {
		this.storageService.store(
			AGENT_MEMORY_STORAGE_KEY,
			JSON.stringify(this.memory),
			StorageScope.WORKSPACE,
			StorageTarget.USER
		);
	}

	async getMemory(): Promise<IAgentMemory> {
		return this.memory;
	}

	async updateShortTerm(observation: string, decision: string): Promise<void> {
		this.memory.shortTerm.observations.push(observation);
		this.memory.shortTerm.decisions.push(decision);
		// Keep short term memory limited
		if (this.memory.shortTerm.observations.length > 20) {
			this.memory.shortTerm.observations.shift();
			this.memory.shortTerm.decisions.shift();
		}
		this._saveMemory();
	}

	async updateLongTerm(context: string): Promise<void> {
		this.memory.longTerm.projectContext = context;
		this._saveMemory();
	}

	async resetMemory(): Promise<void> {
		this.memory = {
			shortTerm: {
				observations: [],
				decisions: [],
			},
			longTerm: {
				projectContext: this.memory.longTerm.projectContext, // Keep context
				pastTasks: [],
			},
		};
		this._saveMemory();
	}
}

registerSingleton(IAgentMemoryService, AgentMemoryService, InstantiationType.Eager);
