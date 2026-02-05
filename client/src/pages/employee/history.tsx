import { LayoutShell } from "@/components/layout-shell";
import { useAttendanceHistory } from "@/hooks/use-attendance";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function HistoryPage() {
  const { data: history, isLoading } = useAttendanceHistory();

  return (
    <LayoutShell title="Attendance History">
      <div className="bg-card rounded-xl border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Punch In</TableHead>
              <TableHead>Punch Out</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {history?.map((record) => {
               let duration = "-";
               if (record.punchIn && record.punchOut) {
                 const start = new Date(record.punchIn).getTime();
                 const end = new Date(record.punchOut).getTime();
                 const hours = (end - start) / (1000 * 60 * 60);
                 duration = `${hours.toFixed(1)} hrs`;
               }

               return (
                <TableRow key={record.id}>
                  <TableCell className="font-medium">{record.date}</TableCell>
                  <TableCell>
                    {record.punchIn ? format(new Date(record.punchIn), "hh:mm a") : "-"}
                  </TableCell>
                  <TableCell>
                    {record.punchOut ? format(new Date(record.punchOut), "hh:mm a") : "-"}
                  </TableCell>
                  <TableCell>{duration}</TableCell>
                  <TableCell>
                    <Badge variant={record.status === 'present' ? 'default' : 'secondary'}>
                      {record.status}
                    </Badge>
                  </TableCell>
                </TableRow>
               );
            })}
          </TableBody>
        </Table>
      </div>
    </LayoutShell>
  );
}
