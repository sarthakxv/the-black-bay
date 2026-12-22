import { CategoryNav } from "@/components/category-nav";

export default function CategoryNotFound() {
  return (
    <div>
      <h1 className="text-[22px] font-semibold">Category unavailable</h1>
      <p className="my-4 text-sm text-muted-foreground">Choose another Top 100 category.</p>
      <CategoryNav />
    </div>
  );
}
