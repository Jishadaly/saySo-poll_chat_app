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
import { scheduleUnlockBody } from "@/lib/unlockBody"

interface DeleteMessageAlertProps {
  open: boolean;
  messageId: string | null;
  userEmail?: string | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: (messageId: string) => void;
}

export function DeleteMessageAlert({
  open,
  messageId,
  userEmail,
  onOpenChange,
  onDeleted,
}: DeleteMessageAlertProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!messageId || !userEmail || isDeleting) return;
    setIsDeleting(true);
    try {
      await axios.delete(`/api/message/item/${messageId}`, {
        params: { email: userEmail },
      });
      onDeleted?.(messageId);
      onOpenChange(false);
      scheduleUnlockBody();
      toast.success("Message deleted");
    } catch (err: unknown) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      if (status === 403) {
        toast.error("You can't delete this message");
      } else if (status === 401) {
        toast.error("Please sign in again");
      } else {
        toast.error("Could not delete message");
      }
    } finally {
      setIsDeleting(false);
      scheduleUnlockBody();
    }
  };

  const handleOpenChange = (next: boolean) => {
    if (!isDeleting) {
      onOpenChange(next);
      if (!next) {
        scheduleUnlockBody();
      }
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this message?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                Everyone in this chat will see{" "}
                <span className="italic text-foreground/80">&quot;This message was deleted&quot;</span>{" "}
                in place of this message. You can delete messages you sent; the poll creator can delete any message.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <Button variant="destructive" disabled={isDeleting || !userEmail} onClick={handleDelete}>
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