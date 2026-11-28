import { Bone, RouteSkeleton } from "@/components/site/RouteSkeleton";

/**
 * A product page while it loads (DESIGN.md, Revision 16): the trail, the square photo and the
 * order panel, as quiet blocks in the same 7/5 split as the real page.
 * (A card opened with the mouse usually skips this: FlowLink preloads it as the mouse arrives.)
 */
export default function ProductLoading() {
  return (
    <RouteSkeleton>
      <div className="mx-auto max-w-[1440px] px-5 pt-8 pb-8 md:px-8 xl:px-12">
        <Bone className="h-4 w-48 rounded-full" />
        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <Bone className="aspect-square rounded-[1.25rem]" />
          </div>
          <div className="lg:col-span-5">
            <Bone className="h-4 w-24 rounded-full" />
            <Bone className="mt-4 h-[clamp(2.25rem,4vw,3.5rem)] w-[min(22rem,85%)] rounded-xl" />
            <Bone className="mt-10 h-5 w-20 rounded-full" />
            <Bone className="mt-3 h-11 w-38 rounded-full" />
            <Bone className="mt-8 h-14 w-full rounded-full sm:w-64" />
            <Bone className="mt-3 h-4 w-[min(24rem,90%)] rounded-full" />
          </div>
        </div>
      </div>
    </RouteSkeleton>
  );
}
