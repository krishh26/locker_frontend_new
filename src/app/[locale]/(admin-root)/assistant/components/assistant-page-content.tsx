"use client";

import { useState } from "react";
import { Copy, FileDown, Loader2, Plus, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  useCreateAiConversationMutation,
  useDownloadAiDocumentMutation,
  useGetAiConversationQuery,
  useGetAiConversationsQuery,
  useSendAiMessageMutation,
  useUploadAiFileMutation,
} from "@/store/api/ai/aiApi";

const PROMPTS = [
  "Draft a one-page learner newsletter. Ask me for any facts you do not have.",
  "Turn these notes into a course summary PDF.",
  "Revise the last newsletter and keep the sections I do not mention.",
];

export function AssistantPageContent() {
  const { data: list } = useGetAiConversationsQuery();
  const [createConversation] = useCreateAiConversationMutation();
  const [activeId, setActiveId] = useState<number | null>(null);
  const { data: thread, isFetching } = useGetAiConversationQuery(activeId!, { skip: !activeId });
  const [sendMessage, { isLoading: isSending }] = useSendAiMessageMutation();
  const [uploadFile] = useUploadAiFileMutation();
  const [downloadDocument] = useDownloadAiDocumentMutation();
  const [draft, setDraft] = useState("");
  const [reviseId, setReviseId] = useState<number | undefined>();

  const openNew = async () => {
    try {
      const result = await createConversation().unwrap();
      setActiveId(result.data.id);
      setReviseId(undefined);
    } catch {
      toast.error("Could not start a chat. The assistant service did not accept the request.");
    }
  };

  const submit = async (text: string) => {
    const content = text.trim();
    if (!content) return;
    let id = activeId;
    try {
      if (!id) {
        const created = await createConversation().unwrap();
        id = created.data.id;
        setActiveId(id);
      }
    } catch {
      toast.error("Could not start a chat. The assistant service did not accept the request.");
      return;
    }
    setDraft("");
    try {
      const result = await sendMessage({ id, content, documentId: reviseId }).unwrap();
      if (result.data.document) setReviseId(result.data.document.id);
    } catch (error: unknown) {
      const message = (error as { data?: { message?: string } })?.data?.message;
      toast.error(message || "The assistant could not reply.");
    }
  };

  return (
    <div className="space-y-6 px-4 pb-8 lg:px-6">
      <PageHeader title="AI assistant" subtitle="Ask a question or create a newsletter PDF" icon={Sparkles} />
      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <Card className="space-y-2 p-3">
          <Button type="button" className="w-full" onClick={openNew}>
            <Plus className="mr-2 h-4 w-4" />
            New chat
          </Button>
          {(list?.data ?? []).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`w-full truncate rounded-md px-2 py-2 text-left text-sm ${activeId === item.id ? "bg-primary/10" : "hover:bg-muted"}`}
              onClick={() => setActiveId(item.id)}
            >
              {item.title}
            </button>
          ))}
        </Card>
        <Card className="flex min-h-[32rem] flex-col p-4">
          <div className="flex-1 space-y-3 overflow-y-auto">
            {!activeId && (
              <div className="space-y-2">
                {PROMPTS.map((prompt) => (
                  <Button key={prompt} type="button" variant="outline" className="h-auto w-full justify-start whitespace-normal text-left" onClick={() => submit(prompt)}>
                    {prompt}
                  </Button>
                ))}
              </div>
            )}
            {isFetching && <Loader2 className="h-5 w-5 animate-spin" />}
            {(thread?.data.messages ?? []).map((message) => (
              <div key={message.id} className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${message.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted"}`}>
                <p className="whitespace-pre-wrap">{message.content}</p>
                {message.role === "assistant" && (
                  <Button type="button" size="sm" variant="ghost" className="mt-1 h-7 px-2" onClick={() => navigator.clipboard.writeText(message.content)}>
                    <Copy className="mr-1 h-3 w-3" />
                    Copy
                  </Button>
                )}
              </div>
            ))}
            {(thread?.data.documents ?? []).map((document) => (
              <div key={document.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <span>{document.title}</span>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => setReviseId(document.id)}>Revise</Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={async () => {
                      const result = await downloadDocument(document.id).unwrap();
                      window.open(result.data.url, "_blank", "noopener,noreferrer");
                    }}
                  >
                    <FileDown className="mr-1 h-4 w-4" />
                    PDF
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-end gap-2">
            <input
              type="file"
              accept=".pdf,.txt,.md,.png,.jpg,.jpeg"
              className="max-w-[9rem] text-xs"
              disabled={!activeId}
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file || !activeId) return;
                try {
                  await uploadFile({ id: activeId, file }).unwrap();
                  toast.success("File added to this chat");
                } catch {
                  toast.error("That file could not be uploaded");
                }
              }}
            />
            <Textarea value={draft} rows={2} placeholder="Ask something, or describe a newsletter" onChange={(event) => setDraft(event.target.value)} />
            <Button type="button" disabled={isSending || !draft.trim()} onClick={() => submit(draft)}>
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
          {reviseId && <p className="mt-2 text-xs text-muted-foreground">The next message revises document {reviseId}.</p>}
        </Card>
      </div>
    </div>
  );
}
