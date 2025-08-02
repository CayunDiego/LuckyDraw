
// src/app/admin/manage-lotteries/edit/[id]/page.tsx
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useGetLotteryById, useUpdateLottery } from "@/lib/hooks/useLotteryQueries"; 
import type { LotterySerializable, UpdateLotteryData } from "@/lib/types"; 
import { ArrowLeft, Loader2, CalendarDays, AlertTriangle, Image as ImageIcon, XCircle } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import NextImage from "next/image"; // Renamed to avoid conflict

// imageUrl is removed from schema for file upload handling
const editLotteryFormSchema = z.object({
  title: z.string().min(5, { message: "El título debe tener al menos 5 caracteres." }).max(100, { message: "El título no puede exceder los 100 caracteres." }),
  drawDate: z.date({ required_error: "Debes seleccionar una fecha para el sorteo." }),
  numberOfPrizes: z.enum(["1", "2", "3", "4"], { required_error: "Debes seleccionar la cantidad de premios." }),
  prizes: z.array(z.string().min(1, { message: "El nombre del premio no puede estar vacío." }).max(50, { message: "El nombre del premio no puede exceder los 50 caracteres." })).refine(data => data.length > 0, {message: "Debe definir al menos un premio"}),
  whatsappNumber: z.string().min(8, { message: "El número de WhatsApp debe tener al menos 8 caracteres." }).regex(/^\+?[1-9]\d{7,14}$/, { message: "Número de WhatsApp inválido. Ej: +1234567890" }),
});

export type EditLotteryFormValues = z.infer<typeof editLotteryFormSchema>;

export default function EditLotteryPage() {
  const params = useParams();
  const router = useRouter();
  const lotteryId = typeof params.id === "string" ? params.id : "";
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const { data: lottery, isLoading: isLoadingLottery, isError, error } = useGetLotteryById(lotteryId);
  const updateLotteryMutation = useUpdateLottery();

  const [originalNumberOfPrizes, setOriginalNumberOfPrizes] = useState(0);
  const [initialPrizeValues, setInitialPrizeValues] = useState<string[]>([]);

  const form = useForm<EditLotteryFormValues>({
    resolver: zodResolver(editLotteryFormSchema),
    defaultValues: {
      title: "",
      drawDate: undefined,
      numberOfPrizes: "1",
      prizes: [],
      whatsappNumber: "",
    },
  });

  useEffect(() => {
    if (lottery) {
      const prizesFromLottery = lottery.prizes || [];
      setOriginalNumberOfPrizes(prizesFromLottery.length);
      setInitialPrizeValues([...prizesFromLottery]);
      setImagePreviewUrl(lottery.imageUrl || null); // Set initial image preview

      form.reset({
        title: lottery.title,
        drawDate: lottery.drawDate ? parseISO(lottery.drawDate) : undefined,
        numberOfPrizes: String(lottery.numberOfPrizes) as "1" | "2" | "3" | "4",
        prizes: [...prizesFromLottery],
        whatsappNumber: lottery.whatsappNumber,
      });
    }
  }, [lottery, form.reset]);

  const watchedNumberOfPrizes = form.watch('numberOfPrizes');
  const numberOfPrizesValue = parseInt(watchedNumberOfPrizes || "0", 10);

  useEffect(() => {
    if (!lottery) return;

    const currentPrizesInForm = form.getValues('prizes') || [];
    let newPrizesArray = [...currentPrizesInForm];

    if (numberOfPrizesValue > newPrizesArray.length) {
      for (let i = newPrizesArray.length; i < numberOfPrizesValue; i++) {
        newPrizesArray.push('');
      }
    } else if (numberOfPrizesValue < newPrizesArray.length) {
      newPrizesArray = newPrizesArray.slice(0, numberOfPrizesValue);
    }

    for (let i = 0; i < Math.min(numberOfPrizesValue, originalNumberOfPrizes); i++) {
      newPrizesArray[i] = initialPrizeValues[i] || '';
    }
    
    if (JSON.stringify(newPrizesArray) !== JSON.stringify(currentPrizesInForm)) {
      form.setValue('prizes', newPrizesArray, { shouldValidate: true, shouldDirty: true });
    }
  }, [watchedNumberOfPrizes, form, originalNumberOfPrizes, initialPrizeValues, lottery]);

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setSelectedImageFile(null);
      setImagePreviewUrl(lottery?.imageUrl || null); // Revert to original if new selection is cancelled
    }
  };

  const removeSelectedImage = (isRemovingExisting: boolean = false) => {
    setSelectedImageFile(null);
    if (isRemovingExisting || !lottery?.imageUrl) {
      setImagePreviewUrl(null);
    } else {
      setImagePreviewUrl(lottery.imageUrl); // Revert to original from lottery data
    }
    const fileInput = document.getElementById('lotteryImageUpload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = "";
    }
    // If we are "removing" an existing image, we'll pass undefined for imageUrl in onSubmit
  };


  async function onSubmit(data: EditLotteryFormValues) {
    setIsSubmitting(true);
    let finalImageUrl: string | undefined | null = lottery?.imageUrl; // Start with existing or undefined

    if (selectedImageFile) { // If a new file is selected, upload it
      setIsUploadingImage(true);
      const formData = new FormData();
      formData.append("file", selectedImageFile);
      formData.append("upload_preset", process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!);
      if (process.env.NEXT_PUBLIC_CLOUDINARY_FOLDER) {
        formData.append("folder", process.env.NEXT_PUBLIC_CLOUDINARY_FOLDER!);
      }

      try {
        const response = await fetch(
          `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
          { method: "POST", body: formData }
        );
        const cloudinaryData = await response.json();
        if (cloudinaryData.secure_url) {
          finalImageUrl = cloudinaryData.secure_url;
          toast({ title: "Nueva imagen subida", description: "La nueva imagen se ha subido a Cloudinary.", variant: "default" });
        } else {
          throw new Error(cloudinaryData.error?.message || "Error al subir la nueva imagen.");
        }
      } catch (uploadError: any) {
        toast({ title: "Error al Subir Imagen", description: uploadError.message, variant: "destructive" });
        setIsUploadingImage(false);
        setIsSubmitting(false);
        return;
      }
      setIsUploadingImage(false);
    } else if (imagePreviewUrl === null && lottery?.imageUrl) {
      // This means the user clicked "Remove Existing Image" (or cleared preview of existing)
      finalImageUrl = undefined; // Explicitly set to undefined to remove it
    }


    const finalPrizesToSend = data.prizes.map((prize, index) => {
      if (index < originalNumberOfPrizes) {
        return initialPrizeValues[index] || '';
      }
      return prize;
    });

    const dataToSend: UpdateLotteryData = {
      title: data.title,
      drawDate: data.drawDate,
      numberOfPrizes: parseInt(data.numberOfPrizes, 10) as 1 | 2 | 3 | 4,
      prizes: finalPrizesToSend,
      whatsappNumber: data.whatsappNumber,
      imageUrl: finalImageUrl, // This will be the new URL, existing URL, or undefined
    };
    
    updateLotteryMutation.mutate({ lotteryId, updates: dataToSend }, {
      onSuccess: () => {
        toast({
          title: "¡Sorteo Actualizado!",
          description: "Los cambios en el sorteo han sido guardados.",
          duration: 5000,
        });
        // Optionally, reset form if desired, or just rely on query invalidation to refetch
        // form.reset(); // Or reset with new values if the page stays
        // setSelectedImageFile(null); // Image state might need specific handling after update
        router.push('/admin/manage-lotteries');
      },
      onError: (error) => {
        toast({
          title: "Error al Actualizar",
          description: error.message || "No se pudieron guardar los cambios.",
          variant: "destructive",
          duration: 7000,
        });
        setIsSubmitting(false);
      },
      onSettled: () => {
         // Only set isSubmitting to false if not redirecting or if an error occurred
        if (!updateLotteryMutation.isSuccess || updateLotteryMutation.isError) {
            setIsSubmitting(false);
        }
      }
    });
  }

  if (isLoadingLottery) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-36 mb-6" />
        <Card className="shadow-lg">
          <CardHeader><Skeleton className="h-8 w-3/4" /></CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-1/3 ml-auto" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError || !lottery) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        <AlertTriangle className="w-16 h-16 text-destructive mb-4" />
        <h2 className="text-2xl font-semibold text-destructive mb-2">Error al Cargar el Sorteo</h2>
        <p className="text-muted-foreground mb-6">
          {error?.message || "No se pudo encontrar el sorteo o ocurrió un error al cargarlo."}
        </p>
        <Button variant="outline" asChild>
          <Link href="/admin/manage-lotteries">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Gestionar Sorteos
          </Link>
        </Button>
      </div>
    );
  }
  
  return (
    <div className="space-y-8">
      <div className="mb-6">
        <Button variant="outline" asChild>
          <Link href="/admin/manage-lotteries">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Gestionar Sorteos
          </Link>
        </Button>
      </div>

      <Card className="shadow-lg border-primary/20">
        <CardHeader>
          <CardTitle className="text-3xl font-bold text-primary">Editar Sorteo: {lottery.title}</CardTitle>
          <CardDescription>Modifica los detalles de tu sorteo. Algunos campos como el total de números o el precio no son editables una vez creado.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Título del Sorteo</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej: Gran Sorteo de Primavera" {...field} />
                    </FormControl>
                    <FormDescription className="text-orange-600 dark:text-orange-400">
                      <AlertTriangle className="inline-block mr-1 h-4 w-4" />
                      Advertencia: Cambiar el título significativamente podría confundir a los participantes si el sorteo ya fue compartido.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="drawDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel className="flex items-center">
                      <CalendarDays className="mr-1.5 h-4 w-4 text-muted-foreground" />
                      Fecha del Sorteo
                    </FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal md:max-w-xs",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP", { locale: es })
                            ) : (
                              <span>Selecciona una fecha</span>
                            )}
                            <CalendarDays className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date < new Date(new Date().setHours(0, 0, 0, 0)) 
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormDescription>Puedes postergar la fecha del sorteo si es necesario.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="numberOfPrizes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cantidad de Premios</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona la cantidad de premios" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="1">1 Premio</SelectItem>
                        <SelectItem value="2">2 Premios</SelectItem>
                        <SelectItem value="3">3 Premios</SelectItem>
                        <SelectItem value="4">4 Premios</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>Define cuántos premios se sortearán. Solo puedes agregar nuevos premios; los existentes no son editables.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {numberOfPrizesValue > 0 && (
                <div className="space-y-4">
                  <FormLabel>Descripción de Premios</FormLabel>
                  {Array.from({ length: numberOfPrizesValue }).map((_, index) => {
                    const isExistingPrize = index < originalNumberOfPrizes;
                    return (
                      <FormField
                        key={index}
                        control={form.control}
                        name={`prizes.${index}`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm text-muted-foreground">
                              Premio {index + 1} {isExistingPrize ? "(Existente - No editable)" : ""}
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={isExistingPrize ? "" : `Ej: Nuevo Premio ${index + 1 - originalNumberOfPrizes}`}
                                {...field}
                                value={field.value || ''}
                                readOnly={isExistingPrize}
                                className={cn(
                                  isExistingPrize && "bg-muted/50 cursor-not-allowed focus:ring-0 text-foreground/70 border-dashed"
                                )}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    );
                  })}
                   <FormField
                      control={form.control}
                      name="prizes" 
                      render={() => (<FormMessage />)}
                    />
                </div>
              )}

              <FormField
                control={form.control}
                name="whatsappNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número de WhatsApp de Contacto</FormLabel>
                    <FormControl>
                      <Input type="tel" placeholder="Ej: +5491123456789" {...field} />
                    </FormControl>
                    <FormDescription>Número para que los participantes se comuniquen.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormItem>
                <FormLabel className="flex items-center">
                  <ImageIcon className="mr-1.5 h-4 w-4 text-muted-foreground" />
                  Imagen del Sorteo
                </FormLabel>
                <FormControl>
                  <Input
                    id="lotteryImageUpload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                  />
                </FormControl>
                {isUploadingImage && (
                  <div className="flex items-center text-sm text-muted-foreground mt-2">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Subiendo imagen...
                  </div>
                )}
                {imagePreviewUrl && (
                  <div className="mt-4 relative w-full max-w-xs group">
                    <p className="text-sm text-muted-foreground mb-1">Vista previa actual:</p>
                    <NextImage // Use NextImage
                      src={imagePreviewUrl}
                      alt="Vista previa de la imagen del sorteo"
                      width={300}
                      height={200}
                      className="rounded-md object-cover border"
                    />
                     <Button 
                        type="button"
                        variant="destructive" 
                        size="icon" 
                        className="absolute top-1 right-1 h-6 w-6 opacity-70 group-hover:opacity-100"
                        onClick={() => removeSelectedImage(true)} // Pass true to indicate removal of existing/previewed
                        aria-label="Eliminar imagen seleccionada/actual"
                    >
                        <XCircle className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                <FormDescription>
                  Sube una nueva imagen para reemplazar la actual o elimina la existente. La imagen se subirá a Cloudinary.
                </FormDescription>
              </FormItem>
              
              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={isSubmitting || isUploadingImage || updateLotteryMutation.isPending} size="lg">
                  {isSubmitting || isUploadingImage ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {isUploadingImage ? "Subiendo Imagen..." : "Guardando Cambios..."}
                    </>
                  ) : (
                    "Guardar Cambios"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}


    