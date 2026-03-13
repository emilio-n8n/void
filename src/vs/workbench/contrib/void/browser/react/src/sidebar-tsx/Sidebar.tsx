/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { useIsDark } from '../util/services.js';
// import { SidebarThreadSelector } from './SidebarThreadSelector.js';
// import { SidebarChat } from './SidebarChat.js';

import '../styles.css'
import { SidebarChat } from './SidebarChat.js';
import ErrorBoundary from './ErrorBoundary.js';
import { AutonomousAgentPanel } from './AutonomousAgentPanel.js';
import { useState } from 'react';

export const Sidebar = ({ className }: { className: string }) => {

	const isDark = useIsDark()
	const [tab, setTab] = useState<'chat' | 'agent'>('chat')

	return <div
		className={`@@void-scope ${isDark ? 'dark' : ''}`}
		style={{ width: '100%', height: '100%' }}
	>
		<div
			// default background + text styles for sidebar
			className={`
				w-full h-full
				bg-void-bg-2
				text-void-fg-1
				flex flex-col
			`}
		>
			<div className="flex border-b border-void-border-3">
				<button
					className={`flex-1 p-2 text-xs font-semibold ${tab === 'chat' ? 'bg-void-bg-1 border-b-2 border-void-fg-1' : 'opacity-60 hover:opacity-100'}`}
					onClick={() => setTab('chat')}
				>
					Chat
				</button>
				<button
					className={`flex-1 p-2 text-xs font-semibold ${tab === 'agent' ? 'bg-void-bg-1 border-b-2 border-void-fg-1' : 'opacity-60 hover:opacity-100'}`}
					onClick={() => setTab('agent')}
				>
					Agent
				</button>
			</div>

			<div className={`w-full flex-grow overflow-hidden`}>
				<ErrorBoundary>
					{tab === 'chat' ? <SidebarChat /> : <AutonomousAgentPanel />}
				</ErrorBoundary>
			</div>
		</div>
	</div>


}

