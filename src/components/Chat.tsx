import React, { useEffect, useRef, useState } from 'react'
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import axios from 'axios';
import { useKindeBrowserClient } from '@kinde-oss/kinde-auth-nextjs';
import { useChatContext } from '@/context/ChatContext';
import pusherJs from 'pusher-js';
import { Button } from './ui/button';
import { Loader2, Reply, SmilePlus, Trash2 } from 'lucide-react';
import { DeleteMessageAlert } from '@/components/DeleteMessageAlert';
import { IMessage } from '@/types/message';
import { cn } from '@/lib/utils';
import { SaysoLoader } from '@/components/SaysoLoader';
import { ProfileImagePreview, ProfilePreviewUser } from '@/components/ProfileImagePreview';
import EmojiPicker, { Theme } from 'emoji-picker-react';
import { useClickOutside } from '@/hooks/useClickOutside';

const HOVER_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

const DELETED_LABEL = "This message was deleted";

interface ChatProps {
    pollId: string;
    onReply: (message: IMessage) => void;
    pollCreatorEmail?: string | null;
}

function ReplyPreview({
    parent,
    onJumpToMessage,
}: {
    parent: IMessage['parentMessage'];
    onJumpToMessage?: (messageId: string) => void;
}) {
    if (!parent) {
        return null;
    }

    if (parent.isDeleted) {
        return (
            <div className="mb-2 rounded-md bg-background/50 px-2 py-1.5 text-xs border-l-2 border-muted-foreground/40 italic text-muted-foreground">
                {DELETED_LABEL}
            </div>
        );
    }

    if (!parent.text) {
        return null;
    }

    const parentId = parent._id;
    const canJump = Boolean(parentId && onJumpToMessage);

    return (
        <button
            type="button"
            disabled={!canJump}
            onClick={() => parentId && onJumpToMessage?.(parentId)}
            className={cn(
                'mb-2 w-full rounded-md bg-background/50 px-2 py-1.5 text-xs text-left border-l-2 border-primary/80',
                canJump && 'cursor-pointer hover:bg-background/80 transition-colors active:scale-[0.99]'
            )}
        >
            <span className="font-medium text-primary">{parent.user?.username ?? 'User'}</span>
            <span className="block text-muted-foreground truncate">{parent.text}</span>
        </button>
    );
}

function MessageReactions({
    message,
    userEmail,
    onReact,
    isOwn,
}: {
    message: IMessage;
    userEmail?: string | null;
    onReact: (emoji: string) => void;
    isOwn: boolean;
}) {
    const reactions = message.reactions ?? [];
    if (reactions.length === 0) {
        return null;
    }

    return (
        <div
            className={cn(
                'flex flex-wrap gap-1 mt-1',
                isOwn ? 'justify-end' : 'justify-start'
            )}
        >
            {reactions.map((reaction) => {
                const count = reaction.users?.length ?? 0;
                const hasMine = reaction.users?.some((u) => u.email === userEmail);
                return (
                    <button
                        key={reaction.emoji}
                        type="button"
                        onClick={() => onReact(reaction.emoji)}
                        className={cn(
                            'inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-xs transition-colors',
                            hasMine
                                ? 'border-primary/50 bg-primary/15'
                                : 'border-border/60 bg-muted/40 hover:bg-muted'
                        )}
                    >
                        <span>{reaction.emoji}</span>
                        <span className="text-muted-foreground">{count}</span>
                    </button>
                );
            })}
        </div>
    );
}

function MessageActions({
    message,
    isOwn,
    canDelete,
    onReply,
    onReact,
    onDelete,
    reacting,
    showReactionPicker,
    onToggleReactionPicker,
    onCloseReactionPicker,
}: {
    message: IMessage;
    isOwn: boolean;
    canDelete: boolean;
    onReply: () => void;
    onReact: (emoji: string) => void;
    onDelete: () => void;
    reacting: boolean;
    showReactionPicker: boolean;
    onToggleReactionPicker: () => void;
    onCloseReactionPicker: () => void;
}) {
    const reactionPickerRef = useRef<HTMLDivElement>(null);
    const reactionToggleRef = useRef<HTMLButtonElement>(null);
    useClickOutside(reactionPickerRef, showReactionPicker, onCloseReactionPicker, [reactionToggleRef]);

    if (message.isDeleted) {
        return null;
    }

    return (
        <div
            className={cn(
                'pointer-events-none absolute top-0 z-20 -translate-y-full opacity-0 transition-opacity',
                'group-hover/message:pointer-events-auto group-hover/message:opacity-100',
                'group-focus-within/message:pointer-events-auto group-focus-within/message:opacity-100',
                isOwn ? 'right-0' : 'left-0'
            )}
        >
            {showReactionPicker && (
                <div
                    ref={reactionPickerRef}
                    className={cn(
                        'pointer-events-auto absolute bottom-full left-0 right-0 mb-1.5 flex z-50 shadow-xl rounded-lg overflow-hidden',
                        isOwn ? 'justify-end' : 'justify-start'
                    )}
                >
                    <EmojiPicker
                        theme={Theme.DARK}
                        width={300}
                        height={360}
                        onEmojiClick={(e) => {
                            if (message._id) {
                                onReact(e.emoji);
                            }
                            onCloseReactionPicker();
                        }}
                    />
                </div>
            )}
            <div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-border/80 bg-popover/95 backdrop-blur px-1 py-0.5 shadow-lg">
                {HOVER_REACTIONS.map((emoji) => (
                    <Button
                        key={emoji}
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full text-base leading-none"
                        onClick={() => message._id && onReact(emoji)}
                    >
                        {emoji}
                    </Button>
                ))}
                <span className="mx-0.5 h-5 w-px bg-border shrink-0" aria-hidden />
                <Button
                    ref={reactionToggleRef}
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    title="More emojis"
                    onClick={onToggleReactionPicker}
                >
                    <SmilePlus className="h-4 w-4" />
                </Button>
                <span className="mx-0.5 h-5 w-px bg-border shrink-0" aria-hidden />
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    title="Reply"
                    onClick={onReply}
                >
                    <Reply className="h-3.5 w-3.5" />
                </Button>
                {canDelete && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full text-destructive hover:text-destructive"
                        title="Delete message"
                        onClick={onDelete}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                )}
                {reacting && <Loader2 className="h-3.5 w-3.5 animate-spin mx-1" />}
            </div>
        </div>
    );
}

export default function Chat({ pollId, onReply, pollCreatorEmail }: ChatProps) {

    const { messages, setMessages } = useChatContext();
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const messageEndref = useRef<HTMLDivElement | null>(null);
    const [typing, setTyping] = useState<boolean | null>(null);
    const [typingUser, setTypingUser] = useState<string | null>(null);
    const [reactingId, setReactingId] = useState<string | null>(null);
    const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
    const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
    const [reactionPickerMessageId, setReactionPickerMessageId] = useState<string | null>(null);
    const [profilePreview, setProfilePreview] = useState<ProfilePreviewUser | null>(null);
    const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());
    const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const { getUser } = useKindeBrowserClient();
    const user = getUser();

    const scrollToBottom = () => {
        messageEndref.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const scrollToMessage = (messageId: string) => {
        const el =
            messageRefs.current.get(messageId) ??
            document.getElementById(`msg-${messageId}`);

        if (!el) {
            return;
        }

        el.scrollIntoView({ behavior: 'smooth', block: 'center' });

        if (highlightTimeoutRef.current) {
            clearTimeout(highlightTimeoutRef.current);
        }
        setHighlightedMessageId(messageId);
        highlightTimeoutRef.current = setTimeout(() => {
            setHighlightedMessageId(null);
        }, 1600);
    };

    useEffect(() => {
        return () => {
            if (highlightTimeoutRef.current) {
                clearTimeout(highlightTimeoutRef.current);
            }
        };
    }, []);

    const handleReaction = async (messageId: string, emoji: string) => {
        if (!user?.email || reactingId) {
            return;
        }
        setReactingId(messageId);
        try {
            await axios.post('/api/message/reaction', {
                messageId,
                emoji,
                email: user.email,
                pollId,
            });
        } catch {
            // pusher updates state
        } finally {
            setReactingId(null);
        }
    };

    useEffect(() => {
        const fetchMessages = async () => {
            try {
                setLoading(true);
                const response = await axios.get(`/api/message/${pollId}`);
                if (!response) {
                    throw new Error('Failed to fetch poll data');
                }
                setMessages(response.data);
            } catch (error: any) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchMessages();

        const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER as string;
        const publicKey = process.env.NEXT_PUBLIC_PUSHER_KEY!
        const pusher = new pusherJs(publicKey, {
            cluster: cluster
        });

        const channel = pusher.subscribe('poll-channel');

        channel.bind('new-message', (data: IMessage) => {
            const dataPoll = data.poll?.toString?.() ?? data.poll;
            if (dataPoll !== pollId) {
                return;
            }
            setMessages((prevMessages: IMessage[] | null) => {
                const list = prevMessages ?? [];
                if (data._id && list.some((m) => m._id === data._id)) {
                    return list;
                }
                return [...list, data];
            });
        });

        channel.bind('message-reaction', (data: { pollId: string; messageId: string; reactions: IMessage['reactions'] }) => {
            if (data.pollId !== pollId) {
                return;
            }
            setMessages((prev: IMessage[] | null) =>
                (prev ?? []).map((m) =>
                    m._id === data.messageId ? { ...m, reactions: data.reactions } : m
                )
            );
        });

        channel.bind('chat-cleared', (data: { pollId: string }) => {
            if (data.pollId !== pollId) {
                return;
            }
            setMessages([]);
        });

        channel.bind('message-deleted', (data: { pollId: string; messageId: string; isDeleted: boolean }) => {
            if (data.pollId !== pollId) {
                return;
            }
            setMessages((prev: IMessage[] | null) =>
                (prev ?? []).map((m) => {
                    if (m._id === data.messageId) {
                        return { ...m, isDeleted: true, reactions: [] };
                    }
                    if (m.parentMessage?._id === data.messageId) {
                        return {
                            ...m,
                            parentMessage: {
                                ...m.parentMessage,
                                isDeleted: true,
                            },
                        };
                    }
                    return m;
                })
            );
        });

        channel.bind('user-typing', (data: { email?: string; name?: string }) => {
            if (data?.email !== user?.email) {
                setTyping(true);
                setTypingUser(data.name ?? null);
                setTimeout(() => setTyping(false), 2000);
            }
        })

        return () => {
            channel.unbind_all();
            channel.unsubscribe();
        };
    }, [pollId, setMessages, user?.email]);

    useEffect(() => {
        if (!loading && messages?.length) {
            scrollToBottom();
        }
    }, [loading, messages?.length, pollId]);


    if (loading) {
        return <SaysoLoader message="Loading messages…" fullScreen={false} />;
    }

    if (error) {
        return (
            <div className="text-sm text-destructive py-8 text-center">Failed to load messages</div>
        );
    }

    if (!messages?.length) {
        return (
            <p className="text-center text-sm text-muted-foreground py-12">
                No messages yet. Start the conversation.
            </p>
        );
    }

    const applyDeletedLocally = (id: string) => {
        setMessages((prev: IMessage[] | null) =>
            (prev ?? []).map((m) => {
                if (m._id === id) {
                    return { ...m, isDeleted: true, reactions: [] };
                }
                if (m.parentMessage?._id === id) {
                    return {
                        ...m,
                        parentMessage: {
                            ...m.parentMessage,
                            isDeleted: true,
                        },
                    };
                }
                return m;
            })
        );
    };

    return (
        <>
        <DeleteMessageAlert
            open={messageToDelete !== null}
            messageId={messageToDelete}
            userEmail={user?.email}
            onOpenChange={(open) => !open && setMessageToDelete(null)}
            onDeleted={applyDeletedLocally}
        />
        <ProfileImagePreview
            user={profilePreview}
            onOpenChange={(open) => !open && setProfilePreview(null)}
        />
        <div className="space-y-5 pb-2">
            {messages.map((message) => {
                const isOwn = user?.email === message?.user?.email;
                const isPollCreator =
                    pollCreatorEmail != null && pollCreatorEmail === user?.email;
                const canDelete = !message.isDeleted && (isOwn || isPollCreator);

                const messageId = message._id;

                return (
                    <div
                        key={messageId ?? message.time}
                        id={messageId ? `msg-${messageId}` : undefined}
                        ref={(node) => {
                            if (!messageId) return;
                            if (node) {
                                messageRefs.current.set(messageId, node);
                            } else {
                                messageRefs.current.delete(messageId);
                            }
                        }}
                        className={cn(
                            'flex gap-2.5 items-end scroll-mt-4 rounded-xl transition-shadow duration-300',
                            isOwn ? 'flex-row-reverse' : 'flex-row',
                            highlightedMessageId === messageId &&
                                'ring-2 ring-primary/60 ring-offset-2 ring-offset-background'
                        )}
                    >
                        <button
                            type="button"
                            className="shrink-0 mb-0.5 rounded-full ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            onClick={() => {
                                const username = message?.user?.username;
                                if (!username) {
                                    return;
                                }
                                setProfilePreview({
                                    username,
                                    profile: message.user?.profile,
                                });
                            }}
                            aria-label={`View ${message?.user?.username ?? "user"}'s profile photo`}
                        >
                            <Avatar className="w-9 h-9 border cursor-pointer hover:opacity-90 transition-opacity">
                                <AvatarImage src={message?.user?.profile} alt="" />
                                <AvatarFallback className="text-xs">
                                    {message?.user?.username?.[0]?.toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                        </button>

                        <div
                            className={cn(
                                'group/message relative flex flex-col max-w-[min(100%,20rem)] sm:max-w-md',
                                isOwn ? 'items-end' : 'items-start'
                            )}
                        >
                            {!isOwn && (
                                <span className="text-xs font-medium text-muted-foreground mb-1 px-1">
                                    {message?.user?.username}
                                </span>
                            )}

                            <div
                                className={cn(
                                    'relative group/bubble',
                                    message.isDeleted && 'opacity-90'
                                )}
                            >
                                <MessageActions
                                    message={message}
                                    isOwn={isOwn}
                                    canDelete={canDelete}
                                    onReply={() => onReply(message)}
                                    onReact={(emoji) => message._id && handleReaction(message._id, emoji)}
                                    onDelete={() => message._id && setMessageToDelete(message._id)}
                                    reacting={reactingId === message._id}
                                    showReactionPicker={reactionPickerMessageId === messageId}
                                    onToggleReactionPicker={() =>
                                        setReactionPickerMessageId((cur) =>
                                            cur === messageId ? null : messageId ?? null
                                        )
                                    }
                                    onCloseReactionPicker={() => setReactionPickerMessageId(null)}
                                />

                            <div
                                className={cn(
                                    'px-3.5 py-2.5 text-sm shadow-sm',
                                    isOwn
                                        ? 'rounded-2xl rounded-br-md bg-secondary text-secondary-foreground'
                                        : 'rounded-2xl rounded-bl-md bg-card border border-border/50'
                                )}
                            >
                                {!message.isDeleted && (
                                    <ReplyPreview
                                        parent={message.parentMessage}
                                        onJumpToMessage={scrollToMessage}
                                    />
                                )}
                                {message.isDeleted ? (
                                    <p className="italic text-muted-foreground text-sm leading-relaxed">
                                        {DELETED_LABEL}
                                    </p>
                                ) : (
                                    <p className="whitespace-pre-wrap break-words leading-relaxed">
                                        {message.text}
                                    </p>
                                )}
                            </div>
                            </div>

                            {!message.isDeleted && (
                                <MessageReactions
                                    message={message}
                                    userEmail={user?.email}
                                    onReact={(emoji) => message._id && handleReaction(message._id, emoji)}
                                    isOwn={isOwn}
                                />
                            )}
                        </div>
                    </div>
                );
            })}

            {typing && (
                <p className="text-xs text-muted-foreground px-1 animate-pulse">
                    {typingUser} is typing…
                </p>
            )}

            <div ref={messageEndref} className="h-px shrink-0" aria-hidden />
        </div>
        </>
    );
}