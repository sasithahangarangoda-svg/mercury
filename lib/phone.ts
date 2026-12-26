import { parsePhoneNumberFromString } from "libphonenumber-js";
export function toWhatsAppPhoneNumber(input:string, defaultCountryCode:"LK" = "LK"){
    const parsed = parsePhoneNumberFromString(input.trim(), defaultCountryCode);
    if (!parsed || !parsed.isValid()){
        throw new Error(`Invalid phone number: ${input}`)
    }
    return parsed.number.replace("+", "");
}

export function toE164PhoneNumber(input:string, defaultCountryCode:"LK" = "LK"){
    const parsed = parsePhoneNumberFromString(input.trim(), defaultCountryCode);
    if (!parsed || !parsed.isValid()){
        throw new Error(`Invalid phone number: ${input}`)
    }
    return parsed.number;
}