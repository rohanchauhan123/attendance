import { LayoutShell } from "@/components/layout-shell";
import { useLocations, useCreateLocation, useDeleteLocation } from "@/hooks/use-employer";
import { Button } from "@/components/ui/button";
import { Plus, MapPin, Trash2, Locate } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLocationSchema, type InsertLocation } from "@shared/schema";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { z } from "zod";
import { MapPicker } from "@/components/map-picker"; // We need to implement this
import { ScrollArea } from "@/components/ui/scroll-area";

// Extend schema to coerce radius to number
const formSchema = insertLocationSchema.omit({ employerId: true }).extend({
  radius: z.coerce.number().min(10, "Radius must be at least 10 meters"),
  lat: z.coerce.number(),
  lng: z.coerce.number(),
});

function CreateLocationDialog() {
  const [open, setOpen] = useState(false);
  const createMutation = useCreateLocation();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      address: "",
      radius: 100,
      lat: 0,
      lng: 0,
    },
  });

  const watchRadius = form.watch("radius");
  const watchLat = form.watch("lat");
  const watchLng = form.watch("lng");

  function onSubmit(data: z.infer<typeof formSchema>) {
    console.log("Form submitted with data:", data);
    createMutation.mutate(data as InsertLocation, {
      onSuccess: () => {
        console.log("Mutation success");
        setOpen(false);
        form.reset();
      },
      onError: (error) => {
        console.error("Mutation error:", error);
      }
    });
  }

  function onInvalid(errors: any) {
    console.error("Form validation errors:", errors);
  }

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        form.setValue("lat", position.coords.latitude);
        form.setValue("lng", position.coords.longitude);
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all">
          <Plus className="w-4 h-4" /> Add Location
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Office Location</DialogTitle>
          <DialogDescription>
            Create a new geofenced location for employee attendance. Employees within the radius will be able to mark attendance.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Main Office" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="radius"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Radius (meters)</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="123 Business Rd" {...field} value={field.value || ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <FormLabel>Coordinates</FormLabel>
                <Button type="button" variant="outline" size="xs" onClick={getCurrentLocation} className="h-8">
                  <Locate className="w-3 h-3 mr-1" /> Use Current
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="lat"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input placeholder="Latitude" type="number" step="any" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lng"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input placeholder="Longitude" type="number" step="any" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="space-y-2">
              <FormLabel>Select on Map</FormLabel>
              <MapPicker
                onLocationSelect={(lat, lng) => {
                  form.setValue("lat", lat);
                  form.setValue("lng", lng);
                }}
                initialLat={watchLat || undefined}
                initialLng={watchLng || undefined}
                radius={watchRadius}
              />
            </div>

            <Button type="submit" className="w-full" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Location"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function LocationsPage() {
  const { data: locations, isLoading } = useLocations();
  const deleteMutation = useDeleteLocation();

  return (
    <LayoutShell title="Locations">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-muted-foreground">Manage authorized geofences for attendance.</p>
          <CreateLocationDialog />
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-24 w-full" />
                </CardContent>
              </Card>
            ))
          ) : locations?.length === 0 ? (
            <div className="col-span-full text-center py-12 bg-card rounded-xl border border-dashed">
              <MapPin className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium">No locations yet</h3>
              <p className="text-muted-foreground">Add your first office location to start tracking attendance.</p>
            </div>
          ) : (
            locations?.map((loc) => (
              <Card key={loc.id} className="hover:shadow-lg transition-all duration-300 border-border/60">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-primary" />
                        {loc.name}
                      </CardTitle>
                      <CardDescription className="mt-1">{loc.address || "No address provided"}</CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive -mr-2 -mt-2"
                      onClick={() => deleteMutation.mutate(loc.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-sm space-y-2">
                    <div className="flex justify-between py-1 border-b border-dashed">
                      <span className="text-muted-foreground">Radius</span>
                      <span className="font-medium">{loc.radius}m</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-dashed">
                      <span className="text-muted-foreground">Coordinates</span>
                      <span className="font-mono text-xs">{loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}</span>
                    </div>
                  </div>
                  {/* Map Preview would go here */}
                  <div className="mt-4 h-32 bg-muted/30 rounded-lg flex items-center justify-center text-xs text-muted-foreground">
                    <MapPin className="w-4 h-4 mr-1" /> Map View
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </LayoutShell>
  );
}
