"use client"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"
import axios from "axios"
import { useState } from "react"
import { toast } from "sonner"

interface DeleteMessageAlertProps {
  open: boolean;
  messageId: string | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: (messageId: string) => void;
}

export function DeleteMessageAlert({
  open,
  messageId,
  onOpenChange,
  onDeleted,
}: DeleteMessageAlertProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!messageId || isDeleting) return;
    setIsDeleting(true);
    try {
      await axios.delete(`/api/message/item/${messageId}`);
      onDeleted?.(messageId);
      onOpenChange(false);
      toast.success("Message deleted");
    } catch {
      toast.error("Could not delete message");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => !isDeleting && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this message?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                This message will be removed for everyone in this chat. You can delete your
                own messages; the poll creator can delete any message.
              </p>
              <p className="text-xs">
                After deletion, this spot in the chat will show:{" "}
                <span className="italic text-foreground/80">&quot;This message was deleted&quot;</span>
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <Button variant="destructive" disabled={isDeleting} onClick={handleDelete}>
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Deleting…
              </>
            ) : (
              "Delete message"
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}