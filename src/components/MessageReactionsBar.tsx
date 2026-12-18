"use client";

import { useMemo, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IMessage, IMessageReaction } from "@/types/message";
import { IUser } from "@/types/user";
import { QUICK_REACTION_EMOJIS } from "@/lib/reactionEmojis";
import { Loader2 } from "lucide-react";

function getMyReactionEmoji(
    reactions: IMessageReaction[],
    userEmail?: string | null
): string | undefined {
    for (const r of reactions) {
        if (r.users?.some((u) => u.email === userEmail)) {
            return r.emoji;
        }
    }
    return undefined;
}

type ReactorRow = { user: IUser; emoji: string };

function buildReactorRows(
    reactions: IMessageReaction[],
    filterEmoji: string | null
): ReactorRow[] {
    const rows: ReactorRow[] = [];
    for (const r of reactions) {
        if (filterEmoji && r.emoji !== filterEmoji) {
            continue;
        }
        for (const u of r.users ?? []) {
            if (u?.email) {
                rows.push({ user: u as IUser, emoji: r.emoji });
            }
        }
    }
    return rows;
}

interface MessageReactionsBarProps {
    message: IMessage;
    userEmail?: string | null;
    onReact: (emoji: string) => void;
    isOwn: boolean;
    reacting?: boolean;
}

export function MessageReactionsBar({
    message,
    userEmail,
    onReact,
    isOwn,
    reacting,
}: MessageReactionsBarProps) {
    const reactions = message.reactions ?? [];
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [filterEmoji, setFilterEmoji] = useState<string | null>(null);

    const totalCount = useMemo(
        () => reactions.reduce((sum, r) => sum + (r.users?.length ?? 0), 0),
        [reactions]
    );

    const myEmoji = getMyReactionEmoji(reactions, userEmail);
    const reactorRows = useMemo(
        () => buildReactorRows(reactions, filterEmoji),
        [reactions, filterEmoji]
    );

    if (reactions.length === 0) {
        return null;
    }

    const openDetails = (emoji: string | null) => {
        setFilterEmoji(emoji);
        setDetailsOpen(true);
    };

    const handleSelfReact = (emoji: string) => {
        if (!userEmail || reacting) {
            return;
        }
        onReact(emoji);
    };

    return (
        <>
            <div
                className={cn(
                    "mt-2 flex flex-wrap items-center gap-1.5",
                    isOwn ? "justify-end" : "justify-start"
                )}
            >
                <button
                    type="button"
                    onClick={() => openDetails(null)}
                    className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors px-1"
                >
                    {totalCount} {totalCount === 1 ? "reaction" : "reactions"}
                </button>
                {reactions.map((reaction) => {
                    const count = reaction.users?.length ?? 0;
                    const hasMine = reaction.users?.some((u) => u.email === userEmail);
                    return (
                        <button
                            key={reaction.emoji}
                            type="button"
                            onClick={() => openDetails(reaction.emoji)}
                            className={cn(
                                "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs shadow-sm transition-colors hover:bg-accent/50",
                                hasMine
                                    ? "border-primary/40 bg-primary/10"
                                    : "border-border/70 bg-background/80"
                            )}
                            title={`${count} reacted with ${reaction.emoji}`}
                        >
                            <span className="text-base leading-none">{reaction.emoji}</span>
                            <span className="tabular-nums text-muted-foreground font-medium">
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>

            <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
                <DialogContent className="sm:max-w-md gap-0 p-0 overflow-hidden">
                    <DialogHeader className="px-4 pt-4 pb-3 text-left border-b border-border/60">
                        <DialogTitle className="text-base">Reactions</DialogTitle>
                        <DialogDescription>
                            {totalCount} {totalCount === 1 ? "person reacted" : "people reacted"}
                            {myEmoji ? ` · yours: ${myEmoji}` : ""}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="px-4 py-3 flex flex-wrap gap-2 border-b border-border/40 bg-muted/20">
                        <button
                            type="button"
                            onClick={() => setFilterEmoji(null)}
                            className={cn(
                                "rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors",
                                filterEmoji === null
                                    ? "border-primary bg-primary/15 text-foreground"
                                    : "border-transparent bg-background hover:bg-muted"
                            )}
                        >
                            All · {totalCount}
                        </button>
                        {reactions.map((r) => (
                            <button
                                key={r.emoji}
                                type="button"
                                onClick={() => setFilterEmoji(r.emoji)}
                                className={cn(
                                    "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors",
                                    filterEmoji === r.emoji
                                        ? "border-primary bg-primary/15"
                                        : "border-transparent bg-background hover:bg-muted"
                                )}
                            >
                                <span>{r.emoji}</span>
                                <span className="text-muted-foreground tabular-nums">
                                    {r.users?.length ?? 0}
                                </span>
                            </button>
                        ))}
                    </div>

                    <ul className="max-h-64 overflow-y-auto px-2 py-2">
                        {reactorRows.length === 0 ? (
                            <li className="py-6 text-center text-sm text-muted-foreground">
                                No reactions in this filter.
                            </li>
                        ) : (
                            reactorRows.map(({ user, emoji }) => {
                                const isMe = user.email === userEmail;
                                return (
                                    <li
                                        key={`${user.email}-${emoji}`}
                                        className={cn(
                                            "flex items-center gap-3 rounded-lg px-2 py-2",
                                            isMe && "bg-primary/5"
                                        )}
                                    >
                                        <Avatar className="h-9 w-9 shrink-0">
                                            <AvatarImage src={user.profile} alt="" />
                                            <AvatarFallback className="text-xs">
                                                {user.username?.[0]?.toUpperCase() ?? "?"}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate">
                                                {user.username}
                                                {isMe && (
                                                    <span className="ml-1.5 text-xs font-normal text-primary">
                                                        (you)
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                        <span
                                            className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-lg shrink-0"
                                            aria-hidden
                                        >
                                            {emoji}
                                        </span>
                                    </li>
                                );
                            })
                        )}
                    </ul>

                    {userEmail && (
                        <div className="border-t border-border/60 px-4 py-3 bg-muted/15 space-y-2">
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                                {myEmoji ? "Change or remove your reaction" : "Add your reaction"}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                                {myEmoji && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={reacting}
                                        onClick={() => handleSelfReact(myEmoji)}
                                    >
                                        {reacting ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            "Remove mine"
                                        )}
                                    </Button>
                                )}
                                {QUICK_REACTION_EMOJIS.map((emoji) => {
                                    const selected = myEmoji === emoji;
                                    return (
                                        <Button
                                            key={emoji}
                                            type="button"
                                            variant={selected ? "default" : "secondary"}
                                            size="icon"
                                            className="h-9 w-9 text-lg"
                                            disabled={reacting}
                                            title={
                                                selected
                                                    ? "Tap Remove mine or pick another emoji"
                                                    : `React with ${emoji}`
                                            }
                                            onClick={() => handleSelfReact(emoji)}
                                        >
                                            {emoji}
                                        </Button>
                                    );
                                })}
                            </div>
                            <p className="text-[11px] text-muted-foreground leading-snug">
                                Only you can change or remove your reaction. Tapping the same emoji
                                again removes it; a different emoji replaces it.
                            </p>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}