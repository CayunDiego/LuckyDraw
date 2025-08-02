
// src/app/admin/create-lottery/page.tsx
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
import { useFirebaseAuth } from "@/lib/hooks/useFirebaseAuth";
import { createLotteryDocument, type CreateLotteryData } from "@/lib/services/lotteryService";
import { ArrowLeft, Loader2, BadgeDollarSign, CalendarDays, Image as ImageIcon, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import NextImage from "next/image"; // Renamed to avoid conflict with Lucide icon

// imageUrl is removed from schema, will be handled by file upload state
const lotteryFormSchema = z.object({
  title: z.string().min(5, { message: "El título debe tener al menos 5 caracteres." }).max(100, { message: "El título no puede exceder los 100 caracteres." }),
  drawDate: z.date({ required_error: "Debes seleccionar una fecha para el sorteo." }),
  totalNumbers: z.enum(["50", "100", "200", "500"], { required_error: "Debes seleccionar un total de números." }),
  pricePerNumber: z.string()
    .min(1, { message: "Debes ingresar un precio."})
    .regex(/^\d+(\.\d{1,2})?$/, { message: "Precio inválido. Ej: 10 o 10.50" })
    .transform(Number)
    .refine(value => value > 0, { message: "El precio debe ser mayor a 0." }),
  numberOfPrizes: z.enum(["1", "2", "3", "4"], { required_error: "Debes seleccionar la cantidad de premios." }),
  prizes: z.array(z.string().min(1, { message: "El nombre del premio no puede estar vacío." }).max(50, { message: "El nombre del premio no puede exceder los 50 caracteres." })).refine(data => data.length > 0, {message: "Debe definir al menos un premio"}),
  whatsappNumber: z.string().min(8, { message: "El número de WhatsApp debe tener al menos 8 caracteres." }).regex(/^\+?[1-9]\d{7,14}$/, { message: "Número de WhatsApp inválido. Ej: +1234567890" }),
});

export type LotteryFormValues = z.infer<typeof lotteryFormSchema>;

export default function CreateLotteryPage() {
  const { user, loading: authLoading } = useFirebaseAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const form = useForm<LotteryFormValues>({
    resolver: zodResolver(lotteryFormSchema),
    defaultValues: {
      title: "",
      drawDate: undefined,
      totalNumbers: undefined, 
      pricePerNumber: undefined, 
      numberOfPrizes: undefined, 
      prizes: [],
      whatsappNumber: "",
    },
  });

  const watchedNumberOfPrizes = form.watch('numberOfPrizes');

  useEffect(() => {
    const numPrizes = parseInt(watchedNumberOfPrizes || "0", 10);
    const currentPrizes = form.getValues('prizes') || [];

    if (numPrizes > 0 && currentPrizes.length !== numPrizes) {
      const newPrizes = Array(numPrizes).fill('').map((_, i) => currentPrizes[i] || '');
      form.setValue('prizes', newPrizes, { shouldValidate: currentPrizes.length > 0, shouldDirty: true });
    } else if (numPrizes === 0 && currentPrizes.length > 0) {
      form.setValue('prizes', [], { shouldValidate: true, shouldDirty: true });
    }
    if (form.formState.isSubmitted || form.formState.dirtyFields.prizes) {
        form.trigger('prizes');
    }
  }, [watchedNumberOfPrizes, form]);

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
      setImagePreviewUrl(null);
    }
  };

  const removeSelectedImage = () => {
    setSelectedImageFile(null);
    setImagePreviewUrl(null);
    const fileInput = document.getElementById('lotteryImageUpload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = "";
    }
  };

  async function onSubmit(data: LotteryFormValues) {
    if (authLoading) {
      toast({ title: "Verificando autenticación...", description: "Por favor, espera un momento.", variant: "default" });
      return;
    }

    if (!user || !user.uid) {
      toast({ 
        title: "Error de Autenticación", 
        description: "No estás autenticado o tu sesión ha expirado. Por favor, inicia sesión de nuevo antes de crear un sorteo.", 
        variant: "destructive",
        duration: 7000 
      });
      console.error("Intento de crear sorteo sin autenticación:", { user });
      return;
    }
    setIsSubmitting(true);
    let uploadedImageUrl: string | undefined = undefined;

    if (selectedImageFile) {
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
          {
            method: "POST",
            body: formData,
          }
        );
        const cloudinaryData = await response.json();
        if (cloudinaryData.secure_url) {
          uploadedImageUrl = cloudinaryData.secure_url;
          toast({ title: "Imagen subida", description: "La imagen se ha subido a Cloudinary.", variant: "default" });
        } else {
          console.error("Cloudinary upload error data:", cloudinaryData);
          throw new Error(cloudinaryData.error?.message || "Error desconocido al subir la imagen a Cloudinary.");
        }
      } catch (uploadError: any) {
        console.error("Error al subir imagen a Cloudinary:", uploadError);
        toast({
          title: "Error al Subir Imagen",
          description: uploadError.message || "No se pudo subir la imagen a Cloudinary.",
          variant: "destructive",
        });
        setIsUploadingImage(false);
        setIsSubmitting(false);
        return;
      }
      setIsUploadingImage(false);
    }

    const lotteryDataToSave: CreateLotteryData = {
      title: data.title,
      drawDate: data.drawDate,
      adminUid: user.uid,
      totalNumbers: parseInt(data.totalNumbers, 10) as 50 | 100 | 200 | 500,
      pricePerNumber: data.pricePerNumber, 
      numberOfPrizes: parseInt(data.numberOfPrizes, 10) as 1 | 2 | 3 | 4,
      prizes: data.prizes,
      whatsappNumber: data.whatsappNumber,
      imageUrl: uploadedImageUrl,
    };

    try {
      const lotteryId = await createLotteryDocument(lotteryDataToSave);
      toast({
        title: "¡Sorteo Creado Exitosamente!",
        description: `El sorteo "${data.title}" ha sido guardado. ID: ${lotteryId}`,
        variant: "default",
      });
      form.reset();
      removeSelectedImage();
      
      setTimeout(() => {
        router.push('/admin/manage-lotteries');
      }, 2000);

    } catch (error) {
      console.error("Error al crear sorteo en page.tsx:", error);
      toast({
        title: "Error al Crear Sorteo",
        description: (error instanceof Error ? error.message : "Ocurrió un error desconocido."),
        variant: "destructive",
        duration: 9000,
      });
      setIsSubmitting(false);
    }
  }

  const numberOfPrizesValue = parseInt(form.watch('numberOfPrizes') || "0", 10);

  return (
    <div className="space-y-8">
      <div className="mb-6">
        <Button variant="outline" asChild>
          <Link href="/admin">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al Panel
          </Link>
        </Button>
      </div>

      <Card className="shadow-lg border-primary/20">
        <CardHeader>
          <CardTitle className="text-3xl font-bold text-primary">Crear Nuevo Sorteo</CardTitle>
          <CardDescription>Configura los detalles de tu nuevo sorteo para empezar a vender números.</CardDescription>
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
                      <Input placeholder="Ej: Gran Sorteo de Primavera" {...field} value={field.value || ''} />
                    </FormControl>
                    <FormDescription>Un nombre descriptivo para tu sorteo.</FormDescription>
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
                    <FormDescription>La fecha en que se realizará el sorteo.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <FormField
                  control={form.control}
                  name="totalNumbers"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total de Números</FormLabel>
                      <Select onValueChange={field.onChange} value={String(field.value)} defaultValue={String(field.value)}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona el total de números" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="50">50 Números</SelectItem>
                          <SelectItem value="100">100 Números</SelectItem>
                          <SelectItem value="200">200 Números</SelectItem>
                          <SelectItem value="500">500 Números</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>Cantidad de números disponibles en el sorteo.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="pricePerNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center">
                        <BadgeDollarSign className="mr-1.5 h-4 w-4 text-muted-foreground" />
                        Precio por Número
                      </FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="Ej: 500 o 2.50" 
                          {...field} 
                          value={field.value === undefined ? '' : String(field.value)} 
                          onChange={e => field.onChange(e.target.value === '' ? undefined : e.target.value)} 
                          min="0.01"
                          step="0.01"
                        />
                      </FormControl>
                      <FormDescription>Valor de cada número (ej. 100, 50.75).</FormDescription>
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
                      <Select onValueChange={field.onChange} value={String(field.value)} defaultValue={String(field.value)}>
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
                      <FormDescription>¿Cuántos premios se sortearán?</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              {numberOfPrizesValue > 0 && (
                <div className="space-y-4">
                  <FormLabel>Descripción de Premios</FormLabel>
                  {Array.from({ length: numberOfPrizesValue }).map((_, index) => (
                    <FormField
                      key={index}
                      control={form.control}
                      name={`prizes.${index}`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm text-muted-foreground">Premio {index + 1}</FormLabel>
                          <FormControl>
                            <Input placeholder={`Ej: TV 50", Viaje a ...`} {...field} value={field.value || ''} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}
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
                      <Input type="tel" placeholder="Ej: +5491123456789" {...field} value={field.value || ''} />
                    </FormControl>
                    <FormDescription>Número para que los participantes se comuniquen (incluye código de país).</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormItem>
                <FormLabel className="flex items-center">
                  <ImageIcon className="mr-1.5 h-4 w-4 text-muted-foreground" />
                  Imagen del Sorteo (Opcional)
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
                    Subiendo imagen a Cloudinary...
                  </div>
                )}
                {imagePreviewUrl && (
                  <div className="mt-4 relative w-full max-w-xs group">
                    <p className="text-sm text-muted-foreground mb-1">Vista previa:</p>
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
                        onClick={removeSelectedImage}
                        aria-label="Eliminar imagen seleccionada"
                    >
                        <XCircle className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                <FormDescription>
                  Sube una imagen atractiva para promocionar tu sorteo. Se subirá a Cloudinary.
                </FormDescription>
              </FormItem>
              
              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={isSubmitting || authLoading || isUploadingImage} size="lg">
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {isUploadingImage ? "Subiendo Imagen..." : "Creando Sorteo..."}
                    </>
                  ) : (
                    "Crear Sorteo"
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

    