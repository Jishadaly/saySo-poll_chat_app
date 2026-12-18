

import React, { useState, useEffect } from 'react';
import { IPoll } from '@/types/poll';
import { usePolls } from '@/context/PollContext';
import TimeAgo from 'javascript-time-ago';
import en from 'javascript-time-ago/locale/en';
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
                    : 'border-transparent hover:bg-muted/60 active:bg-muted/80'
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
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (!Array.isArray(initalPolls)) return;
        initalPolls.forEach((poll) => addPoll(poll));
    }, [initalPolls, addPoll]);

    const filteredPolls = polls.filter((poll) =>
        poll.question.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const list = searchQuery ? filteredPolls : polls;

    return (
        <div className="flex flex-col bg-background flex-1 min-h-0 w-full h-full">
            <div className="px-4 pt-4 pb-3 border-b border-border/60 shrink-0">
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
                {list.map((poll) => (
                    <PollRow
                        key={poll._id}
                        poll={poll}
                        selected={selectedPollId === poll._id}
                        onSelect={() => setSelectedPollId(poll._id)}
                    />
                ))}
                {list.length === 0 && (
                    <div className="text-xs text-muted-foreground px-2 py-8 text-center">
                        {searchQuery ? 'No polls found' : 'No polls yet'}
                    </div>
                )}
            </div>
        </div>
    );
}