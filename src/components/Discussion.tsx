import React, { useEffect, useState } from 'react'
import { PollDrower } from './PollDrower'
import { ScrollArea } from '@radix-ui/react-scroll-area'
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
import EmojiPicker from 'emoji-picker-react';
import { EmojiIcon } from './ui/EmojyIcon'
import { IMessage } from '@/types/message'
import { useChatContext } from '@/context/ChatContext'


interface DiscussionProps {
  pollId: string;
  onPollDeleted?: () => void;
}

export default function Discussion({ pollId, onPollDeleted }: DiscussionProps) {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || isSending) {
      return;
    }
    setIsSending(true);
    try {

      await axios.post('api/message', {
        message,
        email,
        pollId,
        ...(replyTo?._id ? { parentMessageId: replyTo._id } : {}),
      });
      setMessage('');
      setReplyTo(null);
      toast.success('Message sent');

    } catch {
      toast.error('Failed to send message');
    } finally {
      setIsSending(false);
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
    return <div className="flex-1 flex justify-center items-center"> <Loader2 className="md:h-12 md:w-12 animate-spin" />  </div>;
  }

  if (error) {
    return <div className="flex-1 flex justify-center items-center">
      <h2>Error : {error}</h2>
    </div>;
  }


  return (

    <div className="flex-1 flex flex-col">
      <PollDrower
        poll={poll as IPoll}
        onPollDeleted={onPollDeleted}
        onChatCleared={handleChatCleared}
      />

      <div className="flex-1 flex flex-col h-full">
        <div className="bg-background border-b-0 p-4 md:p-6 flex-1 overflow-auto">
          <div className="text-sm font-medium mb-2">Chat</div>
          <ScrollArea className="flex-1 overflow-auto">
            <Chat pollId={pollId} onReply={setReplyTo} />
          </ScrollArea>
        </div>

        {showEmojiPicker && (
                <div className="fixed md:mt-72 mb-2 ml-5 md:10 z-20">
                    <EmojiPicker open={showEmojiPicker} onEmojiClick={handleEmojiClick} />
                </div>
            )}

        <div className="bg-background p-4 md:p-6 border-t rounded-t-3xl sticky bottom-0 left-0 right-0">

          {replyTo && (
            <div className="flex items-start gap-2 max-w-3xl mx-auto mb-3 rounded-lg border border-primary/30 bg-muted/50 px-3 py-2">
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

          <form onSubmit={handleSubmit} className="flex items-center gap-2 max-w-3xl mx-auto">

            <button type="button" className="p-2 rounded-full hover:bg-muted transition" disabled={isSending}>
              <EmojiIcon onClick={toggleEmojiPicker} className="w-6 h-6 text-muted-foreground" />
            </button>

            <Input
              value={message}
              onChange={(e) => { setMessage(e.target.value); handleTyping() }}
              type="text"
              placeholder={replyTo ? 'Write a reply...' : 'Type your message...'}
              className="flex-1"
              disabled={isSending}
            />
            <Button type="submit" disabled={isSending || !message.trim()}>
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