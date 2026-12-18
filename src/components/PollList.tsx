

import React, { useState, useEffect } from 'react';
import { IPoll } from '@/types/poll';
import { usePolls } from '@/context/PollContext';
import TimeAgo from 'javascript-time-ago';
import en from 'javascript-time-ago/locale/en';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { cn } from '@/lib/utils';

TimeAgo.addLocale(en);
const timeAgo = new TimeAgo('en-EN');

interface PollListProps {
    initalPolls: IPoll[];
    selectedPollId: string | null;
    setSelectedPollId: (id: string) => void;
}

function PollRow({
    poll,
    selected,
    onSelect,
}: {
    poll: IPoll;
    selected: boolean;
    onSelect: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onSelect}
            className={cn(
                'w-full text-left rounded-lg px-3 py-2.5 transition-colors border',
                selected
                    ? 'bg-muted border-border shadow-sm'
                    : 'border-transparent hover:bg-muted/60'
            )}
        >
            <div className="font-medium text-sm leading-snug line-clamp-2">{poll.question}</div>
            <div className="text-xs text-muted-foreground mt-1">
                {poll.totalVotes || 0} votes •{' '}
                {poll.createdAt
                    ? timeAgo.format(new Date(poll.createdAt).getTime() - 60 * 1000)
                    : 'Recently'}
            </div>
        </button>
    );
}

export default function PollList({ initalPolls, selectedPollId, setSelectedPollId }: PollListProps) {
    const { polls, addPoll } = usePolls();
    const [showSidebar, setShowSidebar] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (!Array.isArray(initalPolls)) return;
        initalPolls.forEach((poll) => addPoll(poll));
    }, [initalPolls, addPoll]);

    const filteredPolls = polls.filter((poll) =>
        poll.question.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="relative shrink-0">
            <div className="flex justify-center md:hidden mb-2 mt-2 px-2">
                <Button onClick={() => setShowSidebar(!showSidebar)} variant="outline" className="w-full max-w-sm">
                    {showSidebar ? 'Close Polls' : 'Show Polls'}
                </Button>
            </div>

            <div
                className={`fixed top-0 z-20 right-0 h-full bg-background border-l shadow-lg p-4 transition-transform duration-300 md:hidden ${showSidebar ? 'translate-x-0' : 'translate-x-full'
                    }`}
                style={{ width: 'min(100vw, 320px)' }}
            >
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-sm font-medium">Active Polls</h2>
                    <Button onClick={() => setShowSidebar(false)} size="sm" variant="ghost">
                        Close
                    </Button>
                </div>

                <Input
                    type="text"
                    placeholder="Search polls..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="mb-4"
                />

                <div className="space-y-1.5 overflow-auto h-[calc(100vh-140px)] pr-1">
                    {filteredPolls.map((poll) => (
                        <PollRow
                            key={poll._id}
                            poll={poll}
                            selected={selectedPollId === poll._id}
                            onSelect={() => {
                                setSelectedPollId(poll._id);
                                setShowSidebar(false);
                            }}
                        />
                    ))}
                    {filteredPolls.length === 0 && (
                        <div className="text-xs text-muted-foreground px-2">No polls found</div>
                    )}
                </div>
            </div>

            <div className="hidden md:flex md:flex-col bg-background border-r border-border/80 w-full md:w-80 lg:w-96 h-full min-h-0">
                <div className="px-4 pt-4 pb-2 border-b border-border/60">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Active Polls
                    </p>
                    <Input
                        type="text"
                        placeholder="Search polls..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="mt-3"
                    />
                </div>
                <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1.5 min-h-0">
                    {(searchQuery ? filteredPolls : polls).map((poll) => (
                        <PollRow
                            key={poll._id}
                            poll={poll}
                            selected={selectedPollId === poll._id}
                            onSelect={() => setSelectedPollId(poll._id)}
                        />
                    ))}
                    {polls.length === 0 && (
                        <div className="text-xs text-muted-foreground px-2 py-4">No polls yet</div>
                    )}
                </div>
            </div>

        </div>
    );
}