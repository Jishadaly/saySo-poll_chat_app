import React, { useEffect, useRef, useState } from 'react'
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import axios from 'axios';
import { useKindeBrowserClient } from '@kinde-oss/kinde-auth-nextjs';
import { useChatContext } from '@/context/ChatContext';
import pusherJs from 'pusher-js';
import { Button } from './ui/button';
import { ArrowUp, Loader2, Reply } from 'lucide-react';
import { IMessage } from '@/types/message';
import EmojiPicker from 'emoji-picker-react';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '🔥', '🎉'];

interface ChatProps {
    pollId: string;
    onReply: (message: IMessage) => void;
}

function ReplyPreview({ parent }: { parent: IMessage['parentMessage'] }) {
    if (!parent?.text) {
        return null;
    }
    return (
        <div className="mb-2 rounded-md bg-muted/80 px-2 py-1.5 text-xs border-l-2 border-primary">
            <span className="font-medium text-primary">{parent.user?.username ?? 'User'}</span>
            <span className="block text-muted-foreground truncate">{parent.text}</span>
        </div>
    );
}

function ReactionBar({
    message,
    userEmail,
    onReact,
    reacting,
}: {
    message: IMessage;
    userEmail?: string | null;
    onReact: (emoji: string) => void;
    reacting: boolean;
}) {
    const reactions = message.reactions ?? [];
    if (reactions.length === 0 && !reacting) {
        return null;
    }

    return (
        <div className="flex flex-wrap gap-1 mt-2">
            {reactions.map((reaction) => {
                const count = reaction.users?.length ?? 0;
                const hasMine = reaction.users?.some((u) => u.email === userEmail);
                return (
                    <button
                        key={reaction.emoji}
                        type="button"
                        onClick={() => onReact(reaction.emoji)}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors ${
                            hasMine
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border bg-background hover:bg-muted'
                        }`}
                    >
                        <span>{reaction.emoji}</span>
                        <span>{count}</span>
                    </button>
                );
            })}
            {reacting && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
        </div>
    );
}

export default function Chat({ pollId, onReply }: ChatProps) {

    const { messages, setMessages } = useChatContext();
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const messageEndref = useRef<HTMLDivElement | null>(null);
    const [typing, setTyping] = useState<boolean | null>(null);
    const [typingUser, setTypingUser] = useState<string | null>(null);
    const [showGoToTop, setShowGoToTop] = useState<boolean>(false);
    const [reactingId, setReactingId] = useState<string | null>(null);
    const [emojiPickerMessageId, setEmojiPickerMessageId] = useState<string | null>(null);
    const { getUser } = useKindeBrowserClient();
    const user = getUser();

    const scrollToBottom = () => {
        if (messageEndref.current) {
            messageEndref.current.scrollIntoView({ behavior: 'auto' });
        }
    }
    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'auto' });
    }

    const handleReaction = async (messageId: string, emoji: string) => {
        if (!user?.email || reactingId) {
            return;
        }
        setReactingId(messageId);
        setEmojiPickerMessageId(null);
        try {
            await axios.post('/api/message/reaction', {
                messageId,
                emoji,
                email: user.email,
                pollId,
            });
        } catch {
            // optimistic updates come from pusher; ignore on failure
        } finally {
            setReactingId(null);
        }
    };

    useEffect(() => {
        const fetchMessages = async () => {
            try {
                setLoading(true);
                const response = await axios.get(`/api/message/${pollId}`);
                scrollToBottom();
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

        channel.bind('user-typing', (data: { email?: string; name?: string }) => {

            if (data?.email !== user?.email) {

                setTyping(true);
                setTypingUser(data.name ?? null);
                setTimeout(() => setTyping(false), 2000);
            }
        })

        const handleScroll = () => {

            if (window.scrollY > 200) {
                setShowGoToTop(true)
            } else {
                setShowGoToTop(false)
            }
        }

        window.addEventListener('scroll', handleScroll)

        return () => {
            channel.unbind_all();
            channel.unsubscribe();

            window.removeEventListener('scroll', handleScroll)
        };
    }, [pollId, setMessages, user?.email]);


    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[200px]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-sm text-destructive">Failed to load messages</div>
        );
    }

    return (
        <div className="space-y-4 relative min-h-[500px]">

            {
                messages?.map((message) => {
                    const isOwn = user?.email === message?.user?.email;
                    const bubble = (
                        <div className="group relative bg-card rounded-md p-3 max-w-[80%] shadow-sm">
                            <div className={`absolute -top-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ${isOwn ? 'left-0' : 'right-0'}`}>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="icon"
                                    className="h-7 w-7 rounded-full shadow-sm"
                                    title="Reply"
                                    onClick={() => onReply(message)}
                                >
                                    <Reply className="h-3.5 w-3.5" />
                                </Button>
                                {QUICK_REACTIONS.map((emoji) => (
                                    <Button
                                        key={emoji}
                                        type="button"
                                        variant="secondary"
                                        size="icon"
                                        className="h-7 w-7 rounded-full text-sm shadow-sm"
                                        onClick={() => message._id && handleReaction(message._id, emoji)}
                                    >
                                        {emoji}
                                    </Button>
                                ))}
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="icon"
                                    className="h-7 w-7 rounded-full shadow-sm text-xs"
                                    onClick={() =>
                                        setEmojiPickerMessageId((id) =>
                                            id === message._id ? null : message._id ?? null
                                        )
                                    }
                                >
                                    +
                                </Button>
                            </div>

                            {emojiPickerMessageId === message._id && (
                                <div className="absolute z-30 bottom-full mb-1">
                                    <EmojiPicker
                                        onEmojiClick={(e) =>
                                            message._id && handleReaction(message._id, e.emoji)
                                        }
                                        width={280}
                                        height={360}
                                    />
                                </div>
                            )}

                            {!isOwn && (
                                <div className="font-medium text-sm mb-1">{message?.user?.username}</div>
                            )}
                            <ReplyPreview parent={message.parentMessage} />
                            <div className="text-sm whitespace-pre-wrap break-words">{message.text}</div>
                            <ReactionBar
                                message={message}
                                userEmail={user?.email}
                                onReact={(emoji) => message._id && handleReaction(message._id, emoji)}
                                reacting={reactingId === message._id}
                            />
                        </div>
                    );

                    return (
                    <div key={message._id ?? message.time} className={`flex z-0 gap-3 ${isOwn ? 'justify-end' : 'justify-start'}`}>

                        {isOwn ? (
                            <>
                                {bubble}
                                <Avatar className="w-8 h-8 border shrink-0">
                                    <AvatarImage src={message?.user?.profile} alt="" />
                                    <AvatarFallback>{message?.user?.username?.[0]}</AvatarFallback>
                                </Avatar>
                            </>
                        ) : (
                            <>
                                <Avatar className="w-8 h-8 border shrink-0">
                                    <AvatarImage src={message?.user?.profile} alt="" />
                                    <AvatarFallback>{message?.user?.username?.[0]}</AvatarFallback>
                                </Avatar>
                                {bubble}
                            </>
                        )}

                    </div>
                    );
                })
            }



            {showGoToTop && (
                <Button
                    onClick={scrollToTop}
                    className=" absolute bottom-4 sm:ml-6 right-4 rounded-full p-2 bg-neutral-800 text-white shadow-lg hover:bg-primary-dark transition-all z-50"
                    aria-label="Scroll to Top"
                >
                    <ArrowUp className="h-6 w-6" />
                </Button>
            )}



            {typing && (
                <div className="text-sm text-muted-foreground">
                    {typingUser} is typing...
                </div>)
            }

            <div ref={messageEndref} />
        </div>
    )
}