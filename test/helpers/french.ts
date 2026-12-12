// Ces tests vérifient les messages du moteur tels que les voit un utilisateur francophone : la langue de l'interface
// passe en français pour tout le fichier (chaque fichier de test tourne dans son propre processus). Les clés anglaises
// et françaises sont comparées une à une dans i18n.test.ts.
import { setLanguage } from '../../src/shared/i18n';

setLanguage('fr');
