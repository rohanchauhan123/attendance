import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertUser, type InsertLocation } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

// === EMPLOYEES ===

export function useEmployees() {
  return useQuery({
    queryKey: [api.employer.employees.list.path],
    queryFn: async () => {
      const res = await fetch(api.employer.employees.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch employees");
      return api.employer.employees.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertUser) => {
      const res = await fetch(api.employer.employees.create.path, {
        method: api.employer.employees.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.employer.employees.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create employee");
      }
      return api.employer.employees.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.employer.employees.list.path] });
      toast({ title: "Success", description: "Employee added successfully" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.employer.employees.delete.path, { id });
      const res = await fetch(url, {
        method: api.employer.employees.delete.method,
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to delete employee");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.employer.employees.list.path] });
      toast({ title: "Deleted", description: "Employee removed" });
    },
  });
}

// === LOCATIONS ===

export function useLocations() {
  return useQuery({
    queryKey: [api.employer.locations.list.path],
    queryFn: async () => {
      const res = await fetch(api.employer.locations.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch locations");
      return api.employer.locations.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateLocation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertLocation) => {
      const res = await fetch(api.employer.locations.create.path, {
        method: api.employer.locations.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = "/auth";
          throw new Error("Session expired. Please login again.");
        }
        if (res.status === 400) {
          const error = api.employer.locations.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create location");
      }
      return api.employer.locations.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.employer.locations.list.path] });
      toast({ title: "Success", description: "Location added successfully" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });
}

export function useDeleteLocation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.employer.locations.delete.path, { id });
      const res = await fetch(url, {
        method: api.employer.locations.delete.method,
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to delete location");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.employer.locations.list.path] });
      toast({ title: "Deleted", description: "Location removed" });
    },
  });
}

// === REPORTS ===

export function useReports() {
  return useQuery({
    queryKey: [api.employer.reports.list.path],
    queryFn: async () => {
      const res = await fetch(api.employer.reports.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch reports");
      return api.employer.reports.list.responses[200].parse(await res.json());
    },
  });
}
