"use client";

import { useState, useCallback, useRef } from "react";
import {
  EngagementForm,
  type EngagementFormData,
  type EngagementFormHandle,
} from "@/components/engagement/engagement-form";
import { ImagePreview } from "@/components/image-preview";
import { IMAGE_MODELS, type ImageModelId, ASPECT_RATIOS, type AspectRatioId } from "@/lib/image-generator";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, MessageCircleQuestion, Cpu, Copy, Check } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { toast } from "sonner";

interface GenerationResult {
  imageDataUri: string;
  headline: string;
  choices: string[];
  caption: string;
  imagePrompt: string;
}

export default function EngagementPage() {
  const [selectedModel, setSelectedModel] = useState<ImageModelId>(IMAGE_MODELS[0].id);
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>("1:1");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [editedCaption, setEditedCaption] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [lastPayload, setLastPayload] = useState<EngagementFormData | null>(null);
  const formRef = useRef<EngagementFormHandle>(null);

  const currentModelLabel = IMAGE_MODELS.find((m) => m.id === selectedModel)?.label || "Unknown";

  const handleGenerate = useCallback(
    async (data: EngagementFormData) => {
      setIsGenerating(true);
      setLastPayload(data);
      try {
        const res = await fetch("/api/content/generate-engagement", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...data, model: selectedModel, aspectRatio }),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Generation failed");
        }
        const r: GenerationResult = await res.json();
        setResult(r);
        setImageUrl(r.imageDataUri);
        setEditedCaption(r.caption);
        toast.success("สร้างคอนเทนต์สำเร็จ!");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "สร้างคอนเทนต์ไม่สำเร็จ");
      } finally {
        setIsGenerating(false);
      }
    },
    [selectedModel, aspectRatio],
  );

  const handleRegenerate = useCallback(() => {
    if (lastPayload) handleGenerate(lastPayload);
  }, [lastPayload, handleGenerate]);

  const handleCopyCaption = () => {
    navigator.clipboard.writeText(editedCaption);
    setCopied(true);
    toast.success("คัดลอกแคปชั่นแล้ว");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyPrompt = () => {
    if (result?.imagePrompt) {
      navigator.clipboard.writeText(result.imagePrompt);
      setCopiedPrompt(true);
      toast.success("คัดลอก Prompt แล้ว");
      setTimeout(() => setCopiedPrompt(false), 2000);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <PageHeader
          icon={MessageCircleQuestion}
          iconColor="text-orange-500"
          title="Engagement Generator"
          description="สร้างคอนเทนต์คำถาม/ปริศนา ชวนคนคอมเมนต์ → เพิ่มการเข้าถึงให้เพจ"
        />
      </div>

      <div className="grid gap-5 pb-24 md:grid-cols-2">
        {/* ฝั่งซ้าย — ฟอร์ม */}
        <div className="space-y-4">
          {/* AI Model Selector */}
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="p-0">
              <div className="flex items-center gap-2.5 border-b px-4 py-2.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-500/10">
                  <Cpu className="h-3.5 w-3.5 text-blue-500" />
                </div>
                <span className="text-sm font-medium">AI Model</span>
              </div>
              <div className="space-y-3 p-4">
                <div className="flex flex-wrap gap-1.5">
                  {IMAGE_MODELS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedModel(m.id)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        selectedModel === m.id
                          ? "border-blue-500 bg-blue-500/10 text-blue-400"
                          : "border-muted bg-muted/30 text-muted-foreground hover:bg-muted/50"
                      }`}
                    >
                      {m.label}
                      <span className="ml-1 text-[10px] opacity-60">({m.description})</span>
                    </button>
                  ))}
                </div>
                <div>
                  <span className="mb-1.5 block text-xs text-muted-foreground">Aspect Ratio</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ASPECT_RATIOS.map((ar) => (
                      <button
                        key={ar.id}
                        type="button"
                        onClick={() => setAspectRatio(ar.id)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          aspectRatio === ar.id
                            ? "border-blue-500 bg-blue-500/10 text-blue-400"
                            : "border-muted bg-muted/30 text-muted-foreground hover:bg-muted/50"
                        }`}
                      >
                        {ar.label}
                        <span className="ml-1 text-[10px] opacity-60">({ar.description})</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <EngagementForm ref={formRef} onGenerate={handleGenerate} isGenerating={isGenerating} />

          {/* Generate Button */}
          <Button
            className="w-full gap-2 border-0 bg-gradient-to-r from-orange-600 to-pink-600 text-white shadow-md shadow-orange-500/20 transition-shadow hover:from-orange-700 hover:to-pink-700 hover:shadow-lg hover:shadow-orange-500/30"
            onClick={() => formRef.current?.submit()}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <MessageCircleQuestion className="mr-1 h-4 w-4" />
            )}
            {isGenerating ? "กำลังสร้าง..." : "สร้าง Engagement Content"}
          </Button>
        </div>

        {/* ฝั่งขวา — Preview + Caption + Prompt */}
        <div className="space-y-4 md:sticky md:top-4 md:max-h-[calc(100vh-6rem)] md:self-start md:overflow-y-auto">
          <ImagePreview
            imageUrl={imageUrl}
            isGenerating={isGenerating}
            onRegenerate={handleRegenerate}
            modelLabel={currentModelLabel}
          />

          {/* Caption + Choices */}
          {result && !isGenerating && (
            <Card className="border-l-4 border-l-violet-500">
              <CardContent className="p-0">
                <div className="flex items-center gap-2.5 border-b px-4 py-2.5">
                  <span className="text-sm font-medium">แคปชั่น & ตัวเลือก</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto h-7 gap-1 px-2 text-xs"
                    onClick={handleCopyCaption}
                  >
                    {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                    {copied ? "คัดลอกแล้ว" : "คัดลอก"}
                  </Button>
                </div>
                <div className="space-y-3 p-4">
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">Headline</span>
                    <p className="mt-1 text-sm font-bold">{result.headline}</p>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">ตัวเลือก</span>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {result.choices.map((c, i) => (
                        <span
                          key={i}
                          className="rounded-full bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-400"
                        >
                          {i + 1}. {c}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-muted-foreground">แคปชั่น (แก้ไขได้)</span>
                    <Textarea
                      value={editedCaption}
                      onChange={(e) => setEditedCaption(e.target.value)}
                      rows={3}
                      className="mt-1 resize-none text-sm"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Image Prompt */}
          {result?.imagePrompt && !isGenerating && (
            <Card className="border-l-4 border-l-cyan-500">
              <CardContent className="p-0">
                <div className="flex items-center gap-2.5 border-b px-4 py-2.5">
                  <span className="text-sm font-medium">Image Prompt</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto h-7 gap-1 px-2 text-xs"
                    onClick={handleCopyPrompt}
                  >
                    {copiedPrompt ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                    {copiedPrompt ? "คัดลอกแล้ว" : "คัดลอก Prompt"}
                  </Button>
                </div>
                <div className="p-4">
                  <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
                    {result.imagePrompt}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
