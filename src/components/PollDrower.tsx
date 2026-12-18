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
import { useEffect, useState } from "react"
import axios from "axios"
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs"
import pusherJs from "pusher-js"
import { toast } from "sonner"

type DeleteAction = "poll" | "chat" | null;

interface PollDrowerProps {
    poll: IPoll;
    onPollDeleted?: () => void;
    onChatCleared?: () => void;
    onBack?: () => void;
}

export function PollDrower({ poll, onPollDeleted, onChatCleared, onBack }: PollDrowerProps) {

    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [options, setOptions] = useState<[] | null>(null);
    const [deleteAction, setDeleteAction] = useState<DeleteAction>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const { getUser } = useKindeBrowserClient();
    const user = getUser();
    const pollId = poll._id;
    const userEmail = user?.email;

    const isCreator =
        poll.createdBy?.email != null && poll.createdBy.email === userEmail;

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
        try {
            const response = await axios.patch(`/api/options/${optionId}/${userEmail}`);
            const updatedOptions = response.data;
            setOptions(updatedOptions)
        } catch (error: any) {
            setError(error)
        }
    }

    const confirmDelete = async () => {
        if (!deleteAction || isDeleting) {
            return;
        }
        setIsDeleting(true);
        try {
            const scope = deleteAction === "chat" ? "?scope=messages" : "";
            await axios.delete(`/api/polls/${pollId}${scope}`);
            setDeleteAction(null);
            if (deleteAction === "chat") {
                toast.success("Chat deleted");
                onChatCleared?.();
            } else {
                toast.success("Poll deleted");
                onPollDeleted?.();
            }
        } catch {
            toast.error(
                deleteAction === "chat"
                    ? "Failed to delete chat. Only the poll creator can do this."
                    : "Failed to delete poll"
            );
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <>
        <Drawer >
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
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="icon" aria-label="Poll options">
                                        <MoreVertical className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => setDeleteAction("chat")}>
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete chat
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        className="text-destructive focus:text-destructive"
                                        onClick={() => setDeleteAction("poll")}
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete poll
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
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">


                        {options && options.map((option: IOption) => {

                            const hasVoted = option.votedUsers.some((userData:any)=> userData.email ===  user?.email ) 

                            return (

                                <div key={option._id} className="bg-card rounded-md p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="text-sm font-medium">{option.text}</div>
                                        <div className="text-sm font-medium">{option.percentage}%</div>
                                    </div>
                                    <div className="h-2 bg-muted rounded-full">
                                        <div className="h-2 bg-primary rounded-full transition-all duration-500 ease-in-out" style={{ width: `${option.percentage}%` }} />

                                    </div>

                                    <div className="flex items-center justify-between mb-2">
                                        <div>
                                            <Button variant="ghost" onClick={() => handleVoteClick(option._id)
                                            } size="icon" className="mt-2">
                                                <CheckIcon className="w-5 h-5" />
                                                <span className="sr-only">Select</span>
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

        <AlertDialog
            open={deleteAction !== null}
            onOpenChange={(open) => !open && !isDeleting && setDeleteAction(null)}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        {deleteAction === "chat" ? "Delete entire chat?" : "Delete this poll?"}
                    </AlertDialogTitle>
                    <AlertDialogDescription asChild>
                        <div className="space-y-2 text-sm text-muted-foreground">
                            {deleteAction === "chat" ? (
                                <>
                                    <p>
                                        All messages will be permanently removed. The poll and votes remain. Only the poll creator can delete the chat.
                                    </p>
                                    <p className="text-xs">
                                        To hide one message instead, delete it from the chat — others will see{" "}
                                        <span className="italic text-foreground/80">&quot;This message was deleted&quot;</span>.
                                    </p>
                                </>
                            ) : (
                                <p>
                                    This will delete the poll, its options, and all messages. Only the poll creator can do this. This cannot be undone.
                                </p>
                            )}
                        </div>
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                    <Button variant="destructive" onClick={confirmDelete} disabled={isDeleting}>
                        {isDeleting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                {deleteAction === "chat" ? "Deleting…" : "Deleting…"}
                            </>
                        ) : (
                            deleteAction === "chat" ? "Delete chat" : "Delete poll"
                        )}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        </>
    )
}