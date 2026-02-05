import { LayoutShell } from "@/components/layout-shell";
import { useAttendanceStatus, usePunch, useAttendanceHistory } from "@/hooks/use-attendance";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Clock, MapPin, CheckCircle2, XCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

function ClockDisplay() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="text-center space-y-2 py-8">
      <div className="text-6xl font-bold font-mono tracking-wider text-foreground">
        {format(time, "HH:mm:ss")}
      </div>
      <div className="text-lg text-muted-foreground font-medium uppercase tracking-widest">
        {format(time, "EEEE, MMMM do, yyyy")}
      </div>
    </div>
  );
}

function PunchCard() {
  const { data: status, isLoading } = useAttendanceStatus();
  const punchMutation = usePunch();
  const [locationError, setLocationError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setLocationError(null);
        },
        (error) => {
          setLocationError("Location access denied. Please enable GPS.");
        }
      );
    } else {
      setLocationError("Geolocation is not supported by this browser.");
    }
  }, []);

  const handlePunch = () => {
    if (!coords) {
      setLocationError("Waiting for GPS signal...");
      return;
    }
    punchMutation.mutate(coords);
  };

  if (isLoading) return <Card className="h-64 animate-pulse bg-muted" />;

  const isPunchedIn = status?.punchedIn;

  return (
    <Card className="border-2 shadow-xl overflow-hidden relative">
       {/* Background decorative elements */}
       <div className="absolute top-0 right-0 -mt-16 -mr-16 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
       
      <CardContent className="pt-6 relative z-10">
        <ClockDisplay />
        
        <div className="flex flex-col items-center gap-6 pb-8">
          <Button
            size="lg"
            className={`
              w-48 h-48 rounded-full text-2xl font-bold shadow-2xl transition-all duration-300 transform hover:scale-105
              ${isPunchedIn 
                ? "bg-destructive hover:bg-destructive/90 shadow-destructive/25 ring-8 ring-destructive/10" 
                : "bg-primary hover:bg-primary/90 shadow-primary/25 ring-8 ring-primary/10"
              }
            `}
            onClick={handlePunch}
            disabled={punchMutation.isPending || !coords}
          >
            {punchMutation.isPending ? (
              "Processing..."
            ) : isPunchedIn ? (
              <div className="flex flex-col items-center gap-2">
                <span className="text-lg font-medium opacity-90">End Shift</span>
                <span>PUNCH OUT</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <span className="text-lg font-medium opacity-90">Start Shift</span>
                <span>PUNCH IN</span>
              </div>
            )}
          </Button>

          <div className="space-y-2 text-center">
            {locationError ? (
               <div className="flex items-center text-destructive gap-2 text-sm bg-destructive/10 px-4 py-2 rounded-full">
                 <XCircle className="w-4 h-4" /> {locationError}
               </div>
            ) : coords ? (
               <div className="flex items-center text-muted-foreground gap-2 text-sm bg-muted/50 px-4 py-2 rounded-full">
                 <MapPin className="w-4 h-4 text-primary" /> 
                 GPS Signal Acquired
               </div>
            ) : (
               <div className="flex items-center text-muted-foreground gap-2 text-sm animate-pulse">
                 <MapPin className="w-4 h-4" /> Acquiring Location...
               </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RecentHistory() {
  const { data: history } = useAttendanceHistory();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
        <CardDescription>Your last 5 punch records</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {history?.slice(0, 5).map((record) => (
            <div key={record.id} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/5 transition-colors">
              <div className="flex items-center gap-3">
                <div className={`w-2 h-12 rounded-full ${record.status === 'present' ? 'bg-green-500' : 'bg-yellow-500'}`} />
                <div>
                  <p className="font-medium">{record.date}</p>
                  <p className="text-xs text-muted-foreground capitalize">{record.status}</p>
                </div>
              </div>
              <div className="text-right text-sm">
                <div className="text-foreground font-medium">
                  In: {record.punchIn ? format(new Date(record.punchIn), "HH:mm") : "--:--"}
                </div>
                <div className="text-muted-foreground">
                  Out: {record.punchOut ? format(new Date(record.punchOut), "HH:mm") : "--:--"}
                </div>
              </div>
            </div>
          ))}
          {(!history || history.length === 0) && (
            <div className="text-center py-8 text-muted-foreground text-sm">No recent activity</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function EmployeeDashboard() {
  return (
    <LayoutShell title="My Punch Clock">
      <div className="grid gap-8 max-w-4xl mx-auto">
        <PunchCard />
        <RecentHistory />
      </div>
    </LayoutShell>
  );
}
