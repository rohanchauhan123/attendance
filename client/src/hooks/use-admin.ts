import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { type InsertUser } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function useEmployers() {
  return useQuery({
    queryKey: [api.admin.employers.list.path],
    queryFn: async () => {
      const res = await fetch(api.admin.employers.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch employers");
      return api.admin.employers.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateEmployer() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertUser) => {
      const res = await fetch(api.admin.employers.create.path, {
        method: api.admin.employers.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.admin.employers.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create employer");
      }
      return api.admin.employers.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.employers.list.path] });
      toast({ title: "Success", description: "Employer account created" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });
}
