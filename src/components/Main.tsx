"use client"

import React, { useState } from 'react'
import PollList from './PollList';
import { IPoll } from '@/types/poll';
import Discussion from './Discussion';
import { usePolls } from '@/context/PollContext';


export default function Main({ polls }: { polls: IPoll[] }) {
     const [selectedPollId, setSelectedPollId] = useState<string | null>(null);
     const { removePoll } = usePolls();
     
    return (
        <>
            <PollList
                initalPolls={polls || []}
                selectedPollId={selectedPollId}
                setSelectedPollId={(id: string) => setSelectedPollId(id)}
            />
            {selectedPollId ? (
                <Discussion
                    pollId={selectedPollId}
                    onPollDeleted={() => {
                        removePoll(selectedPollId);
                        setSelectedPollId(null);
                    }}
                />
            ) : (
                <div className="flex-1 flex justify-center items-center">
                    <h2>Select a poll to see the discussion</h2>
                </div>
            )}
        </>
    )
}