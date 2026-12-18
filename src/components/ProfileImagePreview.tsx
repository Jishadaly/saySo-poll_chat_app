"use client";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export type ProfilePreviewUser = {
    username: string;
    profile?: string | null;
};

interface ProfileImagePreviewProps {
    user: ProfilePreviewUser | null;
    onOpenChange: (open: boolean) => void;
}

export function ProfileImagePreview({ user, onOpenChange }: ProfileImagePreviewProps) {
    const open = user !== null;
    const initial = user?.username?.[0]?.toUpperCase() ?? "?";

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xs sm:max-w-sm p-0 gap-0 overflow-hidden">
                <DialogHeader className="px-4 pt-4 pb-2 text-left">
                    <DialogTitle>{user?.username ?? "Profile"}</DialogTitle>
                </DialogHeader>
                <div className="relative aspect-square w-full bg-muted">
                    {user?.profile ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={user.profile}
                            alt={`${user.username}'s profile`}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center">
                            <Avatar className="h-24 w-24">
                                <AvatarFallback className="text-3xl">{initial}</AvatarFallback>
                            </Avatar>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}