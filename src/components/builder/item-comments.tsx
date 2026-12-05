"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Loader2Icon, MessageSquareIcon, SendIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import { formatLocalTime } from "@/lib/display";
import { useDisplayPrefs } from "@/components/display-prefs";
import { useIds } from "@/lib/use-ids";
import { addComment, deleteComment, loadComments, type CommentRow } from "@/server/actions/comments";

/** Comments on a booking, under its form, on trips planned together */
export function ItemComments({ itemId, viewerId }: { itemId: string; viewerId: string }) {
  const ids = useIds();
  const prefs = useDisplayPrefs();
  const [comments, setComments] = useState<CommentRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();

  const refresh = () =>
    loadComments(itemId).then(
      (rows) => setComments(rows),
      () => setFailed(true),
    );

  useEffect(() => {
    let alive = true;
    loadComments(itemId).then(
      (rows) => alive && setComments(rows),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [itemId]);

  function post(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    start(async () => {
      try {
        const r = await addComment(itemId, body);
        if (!r.ok) return void toast.error(r.message);
        setText("");
        await refresh();
      } catch {
        toast.error("Couldn't post that. Check your connection and try again.");
      }
    });
  }

  function remove(id: string) {
    start(async () => {
      const r = await deleteComment(id);
      if (!r.ok) toast.error(r.message);
      await refresh();
    });
  }

  const when = (iso: string) => {
    const d = new Date(iso);
    return `${formatDate(d)}, ${formatLocalTime(d, prefs)}`;
  };

  return (
    <section className="space-y-3 border-t pt-5" aria-labelledby={ids("comments")}>
      <h3 id={ids("comments")} className="flex items-center gap-2 font-heading text-base font-extrabold">
        <MessageSquareIcon className="size-4" aria-hidden /> Comments
      </h3>
      {failed ? (
        <p className="text-sm text-muted-foreground">Comments couldn&apos;t load. Check your connection.</p>
      ) : comments === null ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" aria-hidden /> Loading comments…
        </p>
      ) : comments.length ? (
        <ul className="space-y-2">
          {comments.map((c) => (
            <li key={c.id} className="rounded-xl bg-muted/60 px-3 py-2">
              <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  <span className="font-semibold text-foreground">{c.authorId === viewerId ? "You" : (c.authorName ?? "Someone")}</span> ·{" "}
                  <time dateTime={c.createdAt}>{when(c.createdAt)}</time>
                </span>
                {c.canDelete ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="-my-1 size-9"
                    disabled={pending}
                    aria-label="Remove this comment"
                    onClick={() => remove(c.id)}
                  >
                    <Trash2Icon aria-hidden />
                  </Button>
                ) : null}
              </div>
              <p className="text-sm whitespace-pre-line break-words">{c.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No comments yet. Ask the group about times, prices or alternatives.</p>
      )}
      <form onSubmit={post} className="space-y-2">
        <Label htmlFor={ids("comment-text")} className="sr-only">
          Write a comment
        </Label>
        <Textarea
          id={ids("comment-text")}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          rows={2}
          placeholder="Write a comment for the group"
          onKeyDown={(e) => {
            // Ctrl/Cmd+Enter posts
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) post(e);
          }}
        />
        <Button type="submit" variant="outline" className="h-11 w-full" disabled={pending || !text.trim()}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <SendIcon aria-hidden />} Post comment
        </Button>
      </form>
    </section>
  );
}
