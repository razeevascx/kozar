import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/hangry-ui/components/table";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/ui/copy-button";

type CommandRow = {
  id?: string;
  title?: string;
  command: string;
  description: ReactNode;
};

type TableProps = {
  title: string;
  rows: readonly CommandRow[];
  copyable?: boolean;
};

export function CommandTable({
  title,
  rows,
  copyable = false,
}: Readonly<TableProps>) {
  return (
    <Table
      aria-label={title}
      className="table-fixed leading-6 wrap-anywhere max-sm:[&_td]:px-2 max-sm:[&_th]:px-2"
    >
      <TableHeader>
        <TableRow>
          <TableHead className="w-[42%]">Command</TableHead>
          <TableHead>Description</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ id, command, title, description }) => (
          <TableRow key={command} id={id} className="scroll-mt-32">
            <TableHead scope="row" className="text-left align-top">
              <div className="flex flex-col items-start gap-1 sm:flex-row sm:justify-between">
                <code className="min-w-0 text-accent">{command}</code>
                {copyable ? (
                  <div className="sm:-my-2.5">
                    <CopyButton label={`Copy ${command}`} value={command} />
                  </div>
                ) : null}
              </div>
            </TableHead>
            <TableCell className="text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_code]:text-foreground">
              {title ? (
                <strong className="mb-1 block font-medium text-foreground">
                  {title}
                </strong>
              ) : null}
              {description}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function CommandSection({
  id,
  title,
  rows,
  action,
}: Readonly<
  Omit<TableProps, "copyable"> & {
    id?: string;
    action?: ReactNode;
  }
>) {
  return (
    <section
      id={id}
      className="-mx-4 scroll-mt-32 space-y-4 border-t border-border px-4 py-6 sm:-mx-6 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      <CommandTable title={title} rows={rows} copyable />
    </section>
  );
}
