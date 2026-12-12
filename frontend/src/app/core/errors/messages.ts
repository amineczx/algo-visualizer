/**
 * French versions of the messages sent by the back end (Bean Validation and business errors).
 * Unknown messages are shown as they are.
 */
const MESSAGES: Readonly<Record<string, string>> = {
  'must be a well-formed email address': 'Adresse e-mail invalide.',
  'must not be blank': 'Ce champ est obligatoire.',
  'must not be null': 'Ce champ est obligatoire.',
  'must not be empty': 'Ce champ est obligatoire.',
  'must be between 8 and 72 characters': 'Entre 8 et 72 caractères.',
  'must contain at least one digit': 'Doit contenir au moins un chiffre.',
  'must not exceed 72 bytes': 'Mot de passe trop long (72 octets maximum).',
  'must be 3 to 30 characters: letters, digits or underscores': '3 à 30 caractères : lettres, chiffres ou _.',
  'is incorrect': 'Mot de passe actuel incorrect.',
  'must be different from the current password': "Doit être différent du mot de passe actuel.",
  'This email is already registered': 'Cette adresse e-mail est déjà utilisée.',
  'This username is already taken': "Ce nom d'utilisateur est déjà pris.",
  'Invalid email or password': 'E-mail ou mot de passe incorrect.',
  'This account has been disabled': 'Ce compte a été désactivé.',
  'Too many login attempts, please retry later': 'Trop de tentatives de connexion, réessayez plus tard.',
  'The request contains invalid fields': 'Certains champs sont invalides.',
  'This scenario is private': 'Ce scénario est privé.',
  'Sign in to view this private scenario': 'Connectez-vous pour voir ce scénario privé.',
  'Only the owner can modify this scenario': 'Seul son auteur peut modifier ce scénario.',
  'You cannot disable your own account': 'Vous ne pouvez pas désactiver votre propre compte.',
  'This quiz has no questions yet': "Ce quiz n'a pas encore de questions.",
};

export function translateMessage(message: string | undefined | null): string {
  if (!message) return '';
  if (MESSAGES[message]) return MESSAGES[message];
  return message;
}
