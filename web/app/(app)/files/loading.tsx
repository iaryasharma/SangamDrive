import {
  FileListSkeleton,
  PageHeaderSkeleton,
} from "@/components/ui/skeleton";

export default function FilesLoading() {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
      <PageHeaderSkeleton />
      <FileListSkeleton rows={8} />
    </div>
  );
}
