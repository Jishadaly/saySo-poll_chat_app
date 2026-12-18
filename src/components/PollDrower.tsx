import * as React from "react"
import { Button } from "@/components/ui/button"
import {
    Drawer,
    DrawerContent,
    DrawerTrigger,
} from "@/components/ui/drawer"
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CheckIcon, ChevronLeft, Loader2, MoreVertical, Trash2 } from "lucide-react"
import { IPoll } from "@/types/poll"
import { IOption } from "@/types/options"

function userVotedOnOption(option: IOption, email?: string | null): boolean {
    if (!email) {
        return false;
    }
    return option.votedUsers?.some((voter) => voter.email === email) ?? false;
}

function PollVoteStatus({
    options,
    userEmail,
}: {
    options: IOption[];
    userEmail: string;
}) {
    const myOptions = options.filter((opt) => userVotedOnOption(opt, userEmail));
    const hasVoted = myOptions.length > 0;

    return (
        <p
            className={cn(
                "text-sm mb-4 rounded-lg border px-3 py-2",
                hasVoted
                    ? "border-primary/30 bg-primary/10 text-foreground"
                    : "border-border/60 bg-muted/40 text-muted-foreground"
            )}
        >
            {hasVoted ? (
                <>
                    <span className="font-medium text-primary">You voted</span>
                    {" — "}
                    {myOptions.map((o) => o.text).join(", ")}
                </>
            ) : (
                "You haven’t voted yet. Tap the check on an option to vote."
            )}
        </p>
    );
}
import { useEffect, useState } from "react"
import axios from "axios"
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs"
import pusherJs from "pusher-js"
import { toast } from "sonner"
import { scheduleUnlockBody } from "@/lib/unlockBody"
import { cn } from "@/lib/utils"

interface PollDrowerProps {
    poll: IPoll;
    onPollDeleted?: () => void;
    onChatCleared?: () => void;
    onBack?: () => void;
}

export function PollDrower({ poll, onChatCleared, onBack }: PollDrowerProps) {

    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [options, setOptions] = useState<[] | null>(null);
    const [deleteChatOpen, setDeleteChatOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [votingOptionId, setVotingOptionId] = useState<string | null>(null);
    const { getUser } = useKindeBrowserClient();
    const user = getUser();
    const pollId = poll._id;
    const userEmail = user?.email;

    const isCreator =
        poll.createdBy?.email != null && poll.createdBy.email === userEmail;

    const closeDeleteDialog = (open: boolean) => {
        if (!open && !isDeleting) {
            setDeleteChatOpen(false);
            scheduleUnlockBody();
        }
    };

    useEffect(() => {
        if (!deleteChatOpen) {
            scheduleUnlockBody();
        }
    }, [deleteChatOpen]);

    useEffect(() => {

        const fetchPoll = async () => {

            try {
                setLoading(true);
                const response = await axios(`/api/options/${pollId}`);

                if (!response) {
                    throw new Error('Failed to fetch poll data');
                }
                const data = await response.data;
                setOptions(data);
                setLoading(false);

            } catch (error: any) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
            
        };

        if (pollId) {
            fetchPoll();
        }
    }, [pollId]);

    useEffect(() => {

        const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY as string;
        const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER as string;
        const pusher = new pusherJs(pusherKey, {
            cluster: pusherCluster
        });
    
        const channel = pusher.subscribe('poll-channel');
        channel.bind('poll-update', (data: { options: IOption[] }) => {
          setOptions(data.options as []);
        });
    
        return () => {
          pusher.unsubscribe('poll-channel');
        };
      }, []);

    const handleVoteClick = async (optionId: string) => {
        if (votingOptionId || !userEmail) {
            return;
        }
        setVotingOptionId(optionId);
        try {
            const response = await axios.patch(`/api/options/${optionId}/${userEmail}`);
            setOptions(response.data);
        } catch (error: unknown) {
            const message =
                error instanceof Error ? error.message : "Failed to update your vote";
            setError(message);
            toast.error("Could not update your vote. Try again.");
        } finally {
            setVotingOptionId(null);
        }
    };

    const confirmDeleteChat = async () => {
        if (isDeleting || !userEmail) {
            return;
        }
        setIsDeleting(true);
        try {
            await axios.delete(`/api/polls/${pollId}`, {
                params: { scope: "messages", email: userEmail },
            });
            onChatCleared?.();
            toast.success("Chat deleted");
            setDeleteChatOpen(false);
            scheduleUnlockBody();
        } catch {
            toast.error("Failed to delete chat. Only the poll creator can do this.");
        } finally {
            setIsDeleting(false);
            scheduleUnlockBody();
        }
    };

    return (
        <>
        <Drawer modal={false} shouldScaleBackground={false}>
            <div className="shrink-0 border-b border-border/80 bg-background/80">
                <div className="flex items-center justify-between px-4 md:px-6 py-3 gap-2 max-w-2xl mx-auto w-full">
                    {onBack && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="shrink-0 md:hidden"
                            onClick={onBack}
                            aria-label="Back to polls"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </Button>
                    )}
                    <DrawerTrigger asChild>
                        <button type="button" className="flex-1 text-left min-w-0">
                            <h2 className="text-lg md:text-xl font-semibold truncate leading-tight">{poll.question}</h2>
                        </button>
                    </DrawerTrigger>
                    <div className="flex items-center gap-2 shrink-0">
                        {isCreator && (
                            <DropdownMenu modal={false}>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="icon" aria-label="Chat options">
                                        <MoreVertical className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                        className="text-destructive focus:text-destructive"
                                        onSelect={(e) => {
                                            e.preventDefault();
                                            setDeleteChatOpen(true);
                                        }}
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete chat
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                        <DrawerTrigger asChild>
                            <Button variant="outline" className="cursor-pointer">View Poll</Button>
                        </DrawerTrigger>
                    </div>
                </div>
            </div>
            <DrawerContent  >
                <div className="bg-background border-b p-6 md:p-8 pt-0 mt-0">
                    <h2 className="text-2xl font-bold mb-2">{poll.question}</h2>
                    {loading && (
                        <div className="flex justify-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin" />
                        </div>
                    )}
                    {error && (
                        <p className="text-sm text-destructive">{String(error)}</p>
                    )}
                    {!loading && options && userEmail && (
                        <PollVoteStatus options={options} userEmail={userEmail} />
                    )}
                    <div
                        className={cn(
                            "grid grid-cols-1 md:grid-cols-2 gap-4",
                            votingOptionId && "pointer-events-none opacity-80"
                        )}
                        aria-busy={votingOptionId != null}
                    >
                        {options && options.map((option: IOption) => {
                            const isMyVote = userVotedOnOption(option, userEmail);

                            return (

                                <div
                                    key={option._id}
                                    className={cn(
                                        "bg-card rounded-md p-4 border-2 transition-colors",
                                        isMyVote
                                            ? "border-primary bg-primary/5"
                                            : "border-transparent"
                                    )}
                                >
                                    <div className="flex items-center justify-between mb-2 gap-2">
                                        <div className="text-sm font-medium flex items-center gap-2 min-w-0">
                                            <span className="truncate">{option.text}</span>
                                            {isMyVote && (
                                                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-primary bg-primary/15 px-1.5 py-0.5 rounded">
                                                    Your vote
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-sm font-medium shrink-0">{option.percentage}%</div>
                                    </div>
                                    <div className="h-2 bg-muted rounded-full">
                                        <div
                                            className={cn(
                                                "h-2 rounded-full transition-all duration-500 ease-in-out",
                                                isMyVote ? "bg-primary" : "bg-primary/70"
                                            )}
                                            style={{ width: `${option.percentage}%` }}
                                        />

                                    </div>

                                    <div className="flex items-center justify-between mb-2">
                                        <div>
                                            <Button
                                                variant={isMyVote ? "default" : "ghost"}
                                                onClick={() => handleVoteClick(option._id)}
                                                size="icon"
                                                className="mt-2"
                                                disabled={votingOptionId != null}
                                                aria-busy={votingOptionId === option._id}
                                                aria-pressed={isMyVote}
                                            >
                                                {votingOptionId === option._id ? (
                                                    <Loader2 className="w-5 h-5 animate-spin" />
                                                ) : (
                                                    <CheckIcon
                                                        className={cn("w-5 h-5", isMyVote && "stroke-[3]")}
                                                    />
                                                )}
                                                <span className="sr-only">
                                                    {votingOptionId === option._id
                                                        ? "Voting…"
                                                        : isMyVote
                                                          ? "Remove your vote"
                                                          : "Vote for this option"}
                                                </span>
                                            </Button>
                                        </div>

                                        <div>
                                            <div className="text-sm font-medium">{option?.voteCount > 1 ? `${option?.voteCount} votes` : `${option?.voteCount} vote` } </div>

                                        </div>

                                    </div>
                                </div>
                            )

                        })}
                    </div>
                </div>

            </DrawerContent>
        </Drawer>

        <AlertDialog open={deleteChatOpen} onOpenChange={closeDeleteDialog}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete entire chat?</AlertDialogTitle>
                    <AlertDialogDescription>
                        All messages in this discussion will be permanently removed. The poll and voting options will stay. Only you as the poll creator can do this.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                    <Button variant="destructive" onClick={confirmDeleteChat} disabled={isDeleting}>
                        {isDeleting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Deleting…
                            </>
                        ) : (
                            "Delete chat"
                        )}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        </>
    )
}