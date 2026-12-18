import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useClickOutside } from '@/hooks/useClickOutside'
import { PollDrower } from './PollDrower'
import { Input } from './ui/input'
import { Button } from './ui/button'
import { IPoll } from '@/types/poll'
import Chat from './Chat'
import axios from 'axios'
import { toast } from 'sonner'
import { useKindeBrowserClient } from '@kinde-oss/kinde-auth-nextjs'
import debounce from 'lodash.debounce'
import { Loader2, X } from "lucide-react"
import { SendIcon } from './ui/sendIcon'
import EmojiPicker, { Theme } from 'emoji-picker-react';
import { EmojiIcon } from './ui/EmojyIcon'
import { IMessage } from '@/types/message'
import { useChatContext } from '@/context/ChatContext'
import { SaysoLoader } from './SaysoLoader'


interface DiscussionProps {
  pollId: string;
  onPollDeleted?: () => void;
  onBack?: () => void;
}

export default function Discussion({ pollId, onPollDeleted, onBack }: DiscussionProps) {
  const [poll, setPoll] = useState<IPoll | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string>('');
  const [isSending, setIsSending] = useState(false);
  const [replyTo, setReplyTo] = useState<IMessage | null>(null);
  const { getUser } = useKindeBrowserClient();
  const user = getUser();
  const email = user?.email;
  const [showEmojiPicker , setShowEmojiPicker] = useState<boolean>(false);
  const { setMessages } = useChatContext();
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);

  const closeEmojiPicker = useCallback(() => setShowEmojiPicker(false), []);
  useClickOutside(emojiPickerRef, showEmojiPicker, closeEmojiPicker, [emojiButtonRef]);

  useEffect(() => {
    const fetchPoll = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/polls/${pollId}`);

        if (!response) {
          throw new Error('Failed to fetch poll data');
        }
        const data = await response.json();
        setPoll(data);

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
    setReplyTo(null);
    setShowEmojiPicker(false);
  }, [pollId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || isSending) {
      return;
    }
    setIsSending(true);
    let sent = false;
    try {
      await axios.post('api/message', {
        message,
        email,
        pollId,
        ...(replyTo?._id ? { parentMessageId: replyTo._id } : {}),
      });
      sent = true;
      setMessage('');
      setReplyTo(null);
      toast.success('Message sent');
    } catch {
      toast.error('Failed to send message');
    } finally {
      setIsSending(false);
      if (sent) {
        window.setTimeout(() => messageInputRef.current?.focus(), 0);
      }
    }
  }

  const handleEmojiClick = (event: { emoji: string }) => {
    setMessage((prevMessage) => prevMessage + event.emoji);
  };

  const toggleEmojiPicker = () => {
    setShowEmojiPicker((prev) => !prev);
  };

  const handleTyping = debounce(() => {
    if (user?.email) {
      axios.post('/api/typing', {
        pollId,
        email: user?.email,
        name: user?.username
      });
    }

  }, 300);

  const handleChatCleared = () => {
    setMessages([]);
    setReplyTo(null);
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col min-h-0 min-w-0">
        <SaysoLoader message="Loading discussion…" fullScreen={false} className="flex-1" />
      </div>
    );
  }

  if (error) {
    return <div className="flex-1 flex justify-center items-center min-h-0">
      <h2>Error : {error}</h2>
    </div>;
  }


  return (

    <div className="flex-1 flex flex-col min-h-0 min-w-0">
      <PollDrower
        poll={poll as IPoll}
        onPollDeleted={onPollDeleted}
        onChatCleared={handleChatCleared}
        onBack={onBack}
      />

      <div className="flex-1 flex flex-col min-h-0">
        <div
          ref={chatScrollRef}
          className="flex-1 overflow-y-auto overflow-x-hidden px-4 md:px-6 py-4"
        >
          <div className="max-w-2xl mx-auto w-full">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-4">
              Chat
            </p>
            <Chat
              pollId={pollId}
              onReply={setReplyTo}
              pollCreatorEmail={poll?.createdBy?.email}
            />
          </div>
        </div>

        <div className="shrink-0 border-t border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 px-4 md:px-6 py-3 md:py-4">

          {replyTo && (
            <div className="flex items-start gap-2 max-w-2xl mx-auto mb-3 rounded-xl border border-primary/25 bg-muted/30 px-3 py-2">
              <div className="flex-1 min-w-0 border-l-2 border-primary pl-3">
                <p className="text-xs font-medium text-primary">
                  Replying to {replyTo.user?.username ?? 'user'}
                </p>
                <p className="text-sm text-muted-foreground truncate">{replyTo.text}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0 h-8 w-8"
                onClick={() => setReplyTo(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="relative flex items-center gap-2 max-w-2xl mx-auto">

            {showEmojiPicker && (
              <div
                ref={emojiPickerRef}
                className="absolute bottom-full left-0 mb-2 z-30 shadow-xl rounded-lg overflow-hidden"
              >
                <EmojiPicker
                  theme={Theme.DARK}
                  onEmojiClick={handleEmojiClick}
                  width={320}
                  height={380}
                />
              </div>
            )}

            <button
              ref={emojiButtonRef}
              type="button"
              className="p-2 rounded-full hover:bg-muted transition shrink-0"
              disabled={isSending}
              onClick={toggleEmojiPicker}
              aria-label="Add emoji"
            >
              <EmojiIcon className="w-6 h-6 text-muted-foreground" />
            </button>

            <Input
              ref={messageInputRef}
              value={message}
              onChange={(e) => { setMessage(e.target.value); handleTyping() }}
              type="text"
              placeholder={replyTo ? 'Write a reply...' : 'Type your message...'}
              className="flex-1 rounded-full bg-muted/30 border-border/60 h-11"
              disabled={isSending}
            />
            <Button
              type="submit"
              size="icon"
              className="h-11 w-11 shrink-0 rounded-full"
              disabled={isSending || !message.trim()}
            >
              {isSending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <SendIcon className="w-5 h-5 " />
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}