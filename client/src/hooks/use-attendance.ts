import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type PunchRequest } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useAttendanceStatus() {
  return useQuery({
    queryKey: [api.attendance.status.path],
    queryFn: async () => {
      const res = await fetch(api.attendance.status.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch status");
      return api.attendance.status.responses[200].parse(await res.json());
    },
  });
}

export function useAttendanceHistory() {
  return useQuery({
    queryKey: [api.attendance.history.path],
    queryFn: async () => {
      const res = await fetch(api.attendance.history.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch history");
      return api.attendance.history.responses[200].parse(await res.json());
    },
  });
}

export function usePunch() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (coords: PunchRequest) => {
      const res = await fetch(api.attendance.punch.path, {
        method: api.attendance.punch.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(coords),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.attendance.punch.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Punch failed");
      }
      return api.attendance.punch.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.attendance.status.path] });
      queryClient.invalidateQueries({ queryKey: [api.attendance.history.path] });
      
      const action = data.punchOut ? "Out" : "In";
      const time = data.punchOut ? new Date(data.punchOut) : new Date(data.punchIn!);
      
      toast({ 
        title: `Punched ${action} Successfully`,
        description: `Recorded at ${time.toLocaleTimeString()}`
      });
    },
    onError: (err: Error) => {
      toast({ 
        title: "Punch Failed", 
        description: err.message, 
        variant: "destructive" 
      });
    },
  });
}
