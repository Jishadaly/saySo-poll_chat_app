"use client"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Loader2, Trash2 } from "lucide-react"
import axios from "axios"
import { useState } from "react"
import { toast } from "sonner"

interface DeleteChatAlertProps {
  pollId: string;
  onCleared?: () => void;
  trigger?: React.ReactNode;
}

export function DeleteChatAlert({ pollId, onCleared, trigger }: DeleteChatAlertProps) {
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await axios.delete(`/api/polls/${pollId}?scope=messages`);
      toast.success("Chat deleted");
      setOpen(false);
      onCleared?.();
    } catch {
      toast.error("Failed to delete chat. Only the poll creator can do this.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => !isDeleting && setOpen(next)}>
      <AlertDialogTrigger asChild>
        {trigger ?? (
          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive gap-1.5">
            <Trash2 className="h-4 w-4" />
            Delete chat
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete entire chat?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                This will permanently remove all messages in this discussion. The poll and votes will stay.
                Only the poll creator can delete the chat. This cannot be undone.
              </p>
              <p className="text-xs">
                To remove a single message instead, use delete on that message — others will see{" "}
                <span className="italic text-foreground/80">&quot;This message was deleted&quot;</span>{" "}
                in its place.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={isDeleting}
            onClick={handleDelete}
          >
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
  );
}