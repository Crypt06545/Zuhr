// app/admin/dashboard/categories/page.tsx
import { PageHeader } from "../PageHeader";
import { CategoriesManager } from "./CategoriesManager";

const CategoriesPage = () => (
  <div className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
    <PageHeader
      title="Categories"
      description="Organise your products. Add, rename, move or delete categories."
    />
    <CategoriesManager />
  </div>
);

export default CategoriesPage;
