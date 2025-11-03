import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

// Validador para Discord ID
@ValidatorConstraint({ async: false })
export class IsDiscordIdConstraint implements ValidatorConstraintInterface {
  validate(discordId: any, args: ValidationArguments) {
    if (typeof discordId !== 'string') return false;
    
    // Discord IDs son números de 17-19 dígitos
    const discordIdRegex = /^\d{17,19}$/;
    return discordIdRegex.test(discordId);
  }

  defaultMessage(args: ValidationArguments) {
    return 'Discord ID debe ser un número de 17-19 dígitos';
  }
}

export function IsDiscordId(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsDiscordIdConstraint,
    });
  };
}

// Validador para contenido de texto (sin HTML malicioso)
@ValidatorConstraint({ async: false })
export class IsSafeTextConstraint implements ValidatorConstraintInterface {
  validate(text: any, args: ValidationArguments) {
    if (typeof text !== 'string') return false;
    
    // Verificar que no contenga scripts maliciosos
    const dangerousPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi,
      /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
    ];
    
    return !dangerousPatterns.some(pattern => pattern.test(text));
  }

  defaultMessage(args: ValidationArguments) {
    return 'El texto contiene contenido no permitido';
  }
}

export function IsSafeText(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsSafeTextConstraint,
    });
  };
}

// Validador para URLs de imagen
@ValidatorConstraint({ async: false })
export class IsImageUrlConstraint implements ValidatorConstraintInterface {
  validate(url: any, args: ValidationArguments) {
    if (typeof url !== 'string') return false;
    
    try {
      const urlObj = new URL(url);
      const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
      const pathname = urlObj.pathname.toLowerCase();
      
      return allowedExtensions.some(ext => pathname.endsWith(ext));
    } catch {
      return false;
    }
  }

  defaultMessage(args: ValidationArguments) {
    return 'Debe ser una URL válida de imagen (jpg, jpeg, png, gif, webp, svg)';
  }
}

export function IsImageUrl(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsImageUrlConstraint,
    });
  };
}

// Validador para contraseñas fuertes
@ValidatorConstraint({ async: false })
export class IsStrongPasswordConstraint implements ValidatorConstraintInterface {
  validate(password: any, args: ValidationArguments) {
    if (typeof password !== 'string') return false;
    
    // Al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial
    const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return strongPasswordRegex.test(password);
  }

  defaultMessage(args: ValidationArguments) {
    return 'La contraseña debe tener al menos 8 caracteres, incluyendo mayúscula, minúscula, número y carácter especial';
  }
}

export function IsStrongPassword(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsStrongPasswordConstraint,
    });
  };
}

// Validador para rangos de fechas
@ValidatorConstraint({ async: false })
export class IsDateRangeConstraint implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments) {
    const [relatedPropertyName] = args.constraints;
    const relatedValue = (args.object as any)[relatedPropertyName];
    
    if (!value || !relatedValue) return true; // Si alguno es null/undefined, no validar
    
    const startDate = new Date(relatedValue);
    const endDate = new Date(value);
    
    return endDate > startDate;
  }

  defaultMessage(args: ValidationArguments) {
    const [relatedPropertyName] = args.constraints;
    return `La fecha debe ser posterior a ${relatedPropertyName}`;
  }
}

export function IsAfterDate(property: string, validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [property],
      validator: IsDateRangeConstraint,
    });
  };
}