import { Bone, RouteSkeleton } from "@/components/site/RouteSkeleton";

/**
 * The catalogue while it loads (DESIGN.md, Revision 16): the same header, filter bar and grid
 * as the real page (CatalogueBrowser), as quiet blocks, so nothing jumps when the designs arrive.
 */
export default function CatalogueLoading() {
  return (
    <RouteSkeleton>
      <div className="mx-auto max-w-[1440px] px-5 pt-14 md:px-8 lg:pt-20 xl:px-12">
        <Bone className="h-5 w-24 rounded-full" />
        <Bone className="mt-4 h-[clamp(2.75rem,7vw,7rem)] w-[min(36rem,80%)] rounded-xl" />
        <Bone className="mt-6 h-5 w-[min(30rem,90%)] rounded-full" />
        <Bone className="mt-2 h-5 w-[min(22rem,70%)] rounded-full" />
      </div>

      <div className="mt-10 border-y border-fg/10">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-3 md:px-8 lg:flex-row lg:items-center lg:justify-between xl:px-12">
          <div className="flex gap-2 py-1">
            <Bone className="h-10 w-20 rounded-full" />
            <Bone className="h-10 w-24 rounded-full" />
            <Bone className="h-10 w-28 rounded-full" />
          </div>
          <Bone className="h-11 w-full rounded-full lg:w-80" />
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-5 pt-8 pb-8 md:px-8 xl:px-12">
        <Bone className="h-4 w-24 rounded-full" />
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i}>
              <Bone className="aspect-square rounded-[1.25rem]" />
              <Bone className="mt-4 h-4 w-20 rounded-full" />
              <Bone className="mt-2 h-5 w-32 rounded-full" />
            </li>
          ))}
        </ul>
      </div>
    </RouteSkeleton>
  );
}
