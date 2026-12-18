"use client";

import React, { useState, useEffect } from 'react';
import { IPoll } from '@/types/poll';
import { usePolls } from '@/context/PollContext';
import TimeAgo from 'javascript-time-ago';
import en from 'javascript-time-ago/locale/en';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { useKindeBrowserClient } from '@kinde-oss/kinde-auth-nextjs';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Loader2, MoreVertical, Trash2 } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

TimeAgo.addLocale(en);
const timeAgo = new TimeAgo('en-EN');

interface PollListProps {
    initalPolls: IPoll[];
    selectedPollId: string | null;
    setSelectedPollId: (id: string) => void;
    onPollDeleted?: (pollId: string) => void;
}

function PollRow({
    poll,
    selected,
    isCreator,
    onSelect,
    onDeleteChatRequest,
    onDeletePollRequest,
}: {
    poll: IPoll;
    selected: boolean;
    isCreator: boolean;
    onSelect: () => void;
    onDeleteChatRequest: () => void;
    onDeletePollRequest: () => void;
}) {
    return (
        <div
            className={cn(
                'flex items-center gap-1 rounded-lg border transition-colors',
                selected
                    ? 'bg-muted border-border shadow-sm'
                    : 'border-transparent hover:bg-muted/60'
            )}
        >
            <button
                type="button"
                onClick={onSelect}
                className="flex-1 text-left rounded-lg px-3 py-2.5 min-w-0"
            >
                <div className="font-medium text-sm leading-snug line-clamp-2">{poll.question}</div>
                <div className="text-xs text-muted-foreground mt-1">
                    {poll.totalVotes || 0} votes •{' '}
                    {poll.createdAt
                        ? timeAgo.format(new Date(poll.createdAt).getTime() - 60 * 1000)
                        : 'Recently'}
                </div>
            </button>
            {isCreator && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0 mr-1"
                            aria-label="Poll options"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <MoreVertical className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem
                            onClick={(e) => {
                                e.stopPropagation();
                                onDeleteChatRequest();
                            }}
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete chat
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDeletePollRequest();
                            }}
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete poll
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </div>
    );
}

export default function PollList({
    initalPolls,
    selectedPollId,
    setSelectedPollId,
    onPollDeleted,
}: PollListProps) {
    const { polls, addPoll } = usePolls();
    const [searchQuery, setSearchQuery] = useState('');
    const [deleteAction, setDeleteAction] = useState<{
        type: 'chat' | 'poll';
        poll: IPoll;
    } | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const { getUser } = useKindeBrowserClient();
    const userEmail = getUser()?.email;

    useEffect(() => {
        if (!Array.isArray(initalPolls)) return;
        initalPolls.forEach((poll) => addPoll(poll));
    }, [initalPolls, addPoll]);

    const filteredPolls = polls.filter((poll) =>
        poll.question.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const list = searchQuery ? filteredPolls : polls;

    const isPollCreator = (poll: IPoll) =>
        poll.createdBy?.email != null && poll.createdBy.email === userEmail;

    const confirmDelete = async () => {
        if (!deleteAction || !userEmail || isDeleting) return;
        setIsDeleting(true);
        try {
            await axios.delete(`/api/polls/${deleteAction.poll._id}`, {
                params: {
                    email: userEmail,
                    ...(deleteAction.type === 'chat' ? { scope: 'messages' } : {}),
                },
            });
            if (deleteAction.type === 'chat') {
                toast.success('Chat deleted');
            } else {
                toast.success('Poll deleted');
                onPollDeleted?.(deleteAction.poll._id);
            }
            setDeleteAction(null);
        } catch {
            toast.error(
                deleteAction.type === 'chat'
                    ? 'Failed to delete chat. Only the creator can delete it.'
                    : 'Failed to delete poll. Only the creator can delete it.'
            );
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <>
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
                        isCreator={isPollCreator(poll)}
                        onSelect={() => setSelectedPollId(poll._id)}
                        onDeleteChatRequest={() => setDeleteAction({ type: 'chat', poll })}
                        onDeletePollRequest={() => setDeleteAction({ type: 'poll', poll })}
                    />
                ))}
                {list.length === 0 && (
                    <div className="text-xs text-muted-foreground px-2 py-8 text-center">
                        {searchQuery ? 'No polls found' : 'No polls yet'}
                    </div>
                )}
            </div>
        </div>

        <AlertDialog
            open={deleteAction !== null}
            onOpenChange={(open) => !open && !isDeleting && setDeleteAction(null)}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        {deleteAction?.type === 'chat' ? 'Delete entire chat?' : 'Delete this poll?'}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        {deleteAction?.type === 'chat'
                            ? 'All messages in this discussion will be permanently removed. The poll and voting options will stay. Only the poll creator can do this.'
                            : 'This will permanently delete the poll, its options, and all messages. Only the poll creator can do this.'}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                    <Button variant="destructive" disabled={isDeleting} onClick={confirmDelete}>
                        {isDeleting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Deleting…
                            </>
                        ) : (
                            deleteAction?.type === 'chat' ? 'Delete chat' : 'Delete poll'
                        )}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        </>
    );
}