import Image from "next/image";
import { instructor } from "@/lib/site";

/** Photo, role, credentials and profiles, each shown only once it is filled in in lib/site.ts. */
export function InstructorDetails() {
  const { name, role, credentials, photo, profiles } = instructor;
  if (!photo && !role && !credentials.length && !profiles.length) return null;
  return (
    <div className="flex flex-wrap items-start gap-8">
      {photo && <Image src={photo} alt={name} width={240} height={240} className="size-60 object-cover" />}
      <div className="space-y-3">
        {role && <p className="text-[1.25rem] font-bold">{role}</p>}
        {credentials.length > 0 && <ul className="list-disc space-y-1 pl-5">{credentials.map((c) => <li key={c}>{c}</li>)}</ul>}
        {profiles.length > 0 && (
          <p className="flex flex-wrap gap-x-6">
            {profiles.map((p) => <a key={p.url} className="link tap" href={p.url} target="_blank" rel="me noopener noreferrer">{p.label}</a>)}
          </p>
        )}
      </div>
    </div>
  );
}
