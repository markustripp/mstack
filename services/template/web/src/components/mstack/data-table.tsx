import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react"
import { Empty, EmptyTitle } from "@/components/ui/empty"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export function DataTable<T>({
  data,
  columns,
  onOpen,
  empty = "No matches",
  pageSize = 20,
}: {
  data: T[]
  columns: ColumnDef<T>[]
  onOpen?: (row: T) => void
  empty?: string
  pageSize?: number
}) {
  const table = useReactTable({
    data,
    columns,
    initialState: { pagination: { pageSize, pageIndex: 0 } },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })
  return (
    <div className="overflow-hidden rounded-xl border">
      <Table className="min-w-max">
        <TableHeader className="bg-muted/50">
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((h) => {
                const order = h.column.getIsSorted()
                const Icon = order === "asc" ? ArrowUp : order === "desc" ? ArrowDown : ArrowUpDown
                const label = flexRender(h.column.columnDef.header, h.getContext())
                return (
                  <TableHead
                    key={h.id}
                    colSpan={h.colSpan}
                    aria-sort={order ? (order === "asc" ? "ascending" : "descending") : undefined}
                  >
                    {!h.isPlaceholder &&
                      (h.column.getCanSort() ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="-ml-2"
                          onClick={h.column.getToggleSortingHandler()}
                        >
                          {label}
                          <Icon className="size-3 text-muted-foreground" />
                        </Button>
                      ) : (
                        label
                      ))}
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              className={onOpen ? "cursor-pointer" : ""}
              onClick={(e) => {
                if (!(e.target as Element).closest("a,button,input,[role=button]")) onOpen?.(row.original)
              }}
            >
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
          {!data.length && (
            <TableRow>
              <TableCell colSpan={columns.length} className="whitespace-normal">
                <Empty role="status">
                  <EmptyTitle>{empty}</EmptyTitle>
                </Empty>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {table.getPageCount() > 1 && (
        <div className="flex items-center justify-end gap-3 border-t p-2 text-sm">
          {table.getState().pagination.pageIndex + 1} / {table.getPageCount()}
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous page"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next page"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  )
}
