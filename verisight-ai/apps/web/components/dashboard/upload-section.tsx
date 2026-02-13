"use client";

import { useState, useCallback } from "react";
import { Upload, FileVideo, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { videoApi } from "@/lib/api";

interface UploadSectionProps {
  onUploadComplete: (videoId: string, s3Url: string) => void;
}

export function UploadSection({ onUploadComplete }: UploadSectionProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith("video/")) {
        await handleFileUpload(file);
      }
    },
    []
  );

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleFileUpload(file);
    }
  }, []);

  const handleFileUpload = async (file: File) => {
    setSelectedFile(file);
    setUploading(true);
    setProgress(0);

    try {
      const result = await videoApi.upload(file, (progressValue) => {
        setProgress(progressValue);
      });

      onUploadComplete(result.video_id, result.s3_url);
      setSelectedFile(null);
    } catch (error) {
      console.error("Upload failed:", error);
      alert("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <Card className="border-slate-800 bg-slate-900/50">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-slate-400" />
            <h3 className="text-lg font-semibold">Upload Video</h3>
          </div>

          {selectedFile && !uploading && (
            <div className="flex items-center justify-between rounded-lg bg-slate-800/50 p-3">
              <div className="flex items-center gap-2">
                <FileVideo className="h-4 w-4 text-slate-400" />
                <span className="text-sm text-slate-300">{selectedFile.name}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedFile(null)}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          {uploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Uploading...</span>
                <span className="text-slate-300">{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}

          {!selectedFile && !uploading && (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                isDragging
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-slate-700 bg-slate-800/30 hover:border-slate-600"
              }`}
            >
              <Upload className="mx-auto h-12 w-12 text-slate-500 mb-4" />
              <p className="text-sm text-slate-400 mb-2">
                Drag and drop a video file here, or click to browse
              </p>
              <p className="text-xs text-slate-500 mb-4">
                Supported formats: MP4, MOV, AVI (Max 100MB)
              </p>
              <input
                type="file"
                accept="video/*"
                onChange={handleFileSelect}
                className="hidden"
                id="video-upload"
              />
              <Button
                variant="outline"
                onClick={() => document.getElementById("video-upload")?.click()}
                className="mt-2"
              >
                Select File
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
