"use client"

import React, { useState } from 'react'
import PollList from './PollList';
import { IPoll } from '@/types/poll';
import Discussion from './Discussion';
import { usePolls } from '@/context/PollContext';
import { cn } from '@/lib/utils';


export default function Main({ polls }: { polls: IPoll[] }) {
     const [selectedPollId, setSelectedPollId] = useState<string | null>(null);
     const { removePoll } = usePolls();
     
    return (
        <div className="flex-1 flex flex-col md:flex-row min-h-0 w-full overflow-hidden">
            <div
                className={cn(
                    "flex flex-col min-h-0 w-full md:w-80 lg:w-96 md:shrink-0 md:border-r border-border/80",
                    selectedPollId && "hidden md:flex"
                )}
            >
                <PollList
                    initalPolls={polls || []}
                    selectedPollId={selectedPollId}
                    setSelectedPollId={setSelectedPollId}
                    onPollDeleted={(id) => {
                        removePoll(id);
                        if (selectedPollId === id) {
                            setSelectedPollId(null);
                        }
                    }}
                />
            </div>

            {selectedPollId ? (
                <Discussion
                    pollId={selectedPollId}
                    onBack={() => setSelectedPollId(null)}
                    onPollDeleted={() => {
                        removePoll(selectedPollId);
                        setSelectedPollId(null);
                    }}
                />
            ) : (
                <div className="hidden md:flex flex-1 justify-center items-center min-h-0 text-muted-foreground">
                    <p>Select a poll to see the discussion</p>
                </div>
            )}
        </div>
    )
}