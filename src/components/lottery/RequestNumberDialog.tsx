
// src/components/lottery/RequestNumberDialog.tsx
"use client";

import { useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useRequestMultipleLotteryNumbers } from "@/lib/hooks/useLotteryQueries"; 
import type { LotterySerializable, ParticipantRequest } from "@/lib/types";
import { Loader2, User, Hash, CheckCircle, Phone, ListChecks } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

const requestFormSchema = z.object({
  userName: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }).max(50, {message: "Máximo 50 caracteres."}),
  userSurname: z.string().min(2, { message: "El apellido debe tener al menos 2 caracteres." }).max(50, {message: "Máximo 50 caracteres."}),
  userPhoneNumber: z.string().min(8, { message: "El número de celular debe tener al menos 8 dígitos." }).regex(/^\+?[1-9]\d{7,14}$/, { message: "Número de celular inválido. Ej: +1234567890 o 1234567890" }),
});

type RequestFormValues = z.infer<typeof requestFormSchema>;

interface RequestNumberDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  lottery: LotterySerializable; 
  selectedNumbers: number[];
  onNumbersRequested: () => void;
}

export default function RequestNumberDialog({
  isOpen,
  onOpenChange,
  lottery,
  selectedNumbers,
  onNumbersRequested,
}: RequestNumberDialogProps) {
  const { toast } = useToast();
  const { mutate: requestMultipleNumbersMutation, isPending: isRequesting } = useRequestMultipleLotteryNumbers();

  const form = useForm<RequestFormValues>({
    resolver: zodResolver(requestFormSchema),
    defaultValues: {
      userName: "",
      userSurname: "",
      userPhoneNumber: "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      form.reset({ 
        userName: "",
        userSurname: "",
        userPhoneNumber: "",
      });
    }
  }, [isOpen, form]);


  const generateWhatsAppMessage = (
    lotteryTitle: string, 
    adminWhatsApp: string, 
    formData: RequestFormValues,
    numbersToRequest: number[]
  ) => {
    let message = `Hola 👋, quiero solicitar los siguientes números para el sorteo "${lotteryTitle}":\n\n`;
    message += `*Números Seleccionados:* ${numbersToRequest.join(', ')}\n\n`;
    message += `*Datos del Solicitante:*\n`;
    message += `  Nombre: ${formData.userName} ${formData.userSurname}\n`;
    message += `  Celular: ${formData.userPhoneNumber}\n\n`;
    message += "¡Muchas gracias! ✨";
    const encodedMessage = encodeURIComponent(message);
    return `https://wa.me/${adminWhatsApp.replace(/\D/g, '')}?text=${encodedMessage}`;
  };

  const onSubmit: SubmitHandler<RequestFormValues> = (data) => {
    console.log("EJECUTA EL SUBMIT")
    if (!lottery.id) {
        toast({title: "Error", description: "ID del sorteo no encontrado.", variant: "destructive"});
        return;
    }
    if (selectedNumbers.length === 0) {
        toast({title: "Error", description: "No hay números seleccionados para solicitar.", variant: "destructive"});
        return;
    }

    const participantRequests: ParticipantRequest[] = selectedNumbers.map(numValue => ({
        numberValue: numValue,
        userName: data.userName,
        userSurname: data.userSurname,
        userPhoneNumber: data.userPhoneNumber, 
    }));
    console.log("participantRequests", participantRequests)
    
    requestMultipleNumbersMutation(
      {
        lotteryId: lottery.id!,
        requests: participantRequests,
      },
      {
        onSuccess: () => {
          toast({
            title: "¡Números Solicitados Exitosamente!",
            description: `Tu solicitud ha sido enviada. El administrador se pondrá en contacto.`,
            variant: "default",
            duration: 4000, // Duración de 4 segundos
            action: <CheckCircle className="text-green-500" />,
          });
          
          const whatsappUrl = generateWhatsAppMessage(lottery.title, lottery.whatsappNumber, data, selectedNumbers);
          window.open(whatsappUrl, '_blank');
          
          onNumbersRequested(); 
          form.reset();
        },
        onError: (error) => {
          console.log("error ============", error)
          toast({
            title: `Error al solicitar números`,
            description: error.message || "No se pudo completar la solicitud.",
            variant: "destructive",
          });
        }
      }
    );
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md md:max-w-lg bg-card">
        <DialogHeader>
          <DialogTitle className="text-primary text-2xl">Confirmar Solicitud de Números</DialogTitle>
          <DialogDescription>
            Completa tus datos. El administrador te contactará por WhatsApp para confirmar.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="p-4 border rounded-md shadow-sm bg-background/50 space-y-3">
            <h4 className="font-semibold text-lg text-primary flex items-center">
              <ListChecks className="mr-2 h-5 w-5" />
              Números Seleccionados:
            </h4>
            <div className="flex flex-wrap gap-2">
              {selectedNumbers.map(num => (
                <Badge key={num} variant="secondary" className="text-base px-3 py-1">
                  {num}
                </Badge>
              ))}
            </div>
             {selectedNumbers.length === 0 && (
                <p className="text-sm text-muted-foreground">No has seleccionado ningún número.</p>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="userName" className="text-foreground/80 flex items-center mb-1">
                  <User className="mr-1.5 h-4 w-4 text-muted-foreground"/>Nombre(s)
              </Label>
              <Input
                id="userName"
                {...form.register("userName")}
                className="bg-background"
                placeholder="Tu nombre o nombres"
              />
              {form.formState.errors.userName && (
                <p className="text-xs text-destructive mt-1">{form.formState.errors.userName?.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="userSurname" className="text-foreground/80 flex items-center mb-1">
                  <User className="mr-1.5 h-4 w-4 text-muted-foreground"/>Apellido(s)
              </Label>
              <Input
                id="userSurname"
                {...form.register("userSurname")}
                className="bg-background"
                placeholder="Tu apellido o apellidos"
              />
              {form.formState.errors.userSurname && (
                <p className="text-xs text-destructive mt-1">{form.formState.errors.userSurname?.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="userPhoneNumber" className="text-foreground/80 flex items-center mb-1">
                  <Phone className="mr-1.5 h-4 w-4 text-muted-foreground"/>Número de Celular (WhatsApp)
              </Label>
              <Input
                id="userPhoneNumber"
                type="tel"
                {...form.register("userPhoneNumber")}
                className="bg-background"
                placeholder="Ej: +5491123456789"
              />
              {form.formState.errors.userPhoneNumber && (
                <p className="text-xs text-destructive mt-1">{form.formState.errors.userPhoneNumber?.message}</p>
              )}
            </div>
          </div>
          
          <DialogFooter className="mt-6 pt-4 border-t">
            <DialogClose asChild>
                <Button type="button" variant="outline" disabled={isRequesting}>
                Cancelar
                </Button>
            </DialogClose>
            <Button type="submit" disabled={isRequesting || selectedNumbers.length === 0 || (!form.formState.isValid && form.formState.isSubmitted)}>
              {isRequesting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Procesando Solicitud...
                </>
              ) : (
                `Pedir ${selectedNumbers.length} Número${selectedNumbers.length !== 1 ? 's' : ''} y Enviar por WhatsApp`
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

