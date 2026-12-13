// Client-only static Vite imports for all 18 high-resolution photographic studio backdrops
// (12 themed studio artworks + 6 curated papyrus backdrops).
// Never import this module from server.ts.

import temaAppTechNeonImg from '../assets/images/tema_app_tech_neon_1797098475835.jpg';
import temaAppCleanMinimalImg from '../assets/images/tema_app_clean_minimal_1797098510637.jpg';
import temaEventoPalcoCinemaImg from '../assets/images/tema_evento_palco_cinema_1797098475452.jpg';
import temaEventoGalaModernoImg from '../assets/images/tema_evento_gala_moderno_1797098513974.jpg';
import temaLivroEditorialAtelierImg from '../assets/images/tema_livro_editorial_atelier_1797098476687.jpg';
import temaLivroNoturnoClassicoImg from '../assets/images/tema_livro_noturno_classico_1797098534355.jpg';
import temaCampanhaImpactoStudioImg from '../assets/images/tema_campanha_impacto_studio_1797098478434.jpg';
import temaCampanhaVarejoLuxoImg from '../assets/images/tema_campanha_varejo_luxo_1797098512749.jpg';
import temaFestaAniversarioGlamourImg from '../assets/images/tema_festa_aniversario_glamour_1797098480120.jpg';
import temaFestaColoridaAlegreImg from '../assets/images/tema_festa_colorida_alegre_1797098513182.jpg';
import temaCasamentoFloralEleganteImg from '../assets/images/tema_casamento_floral_elegante_1797098480768.jpg';
import temaCasamentoNoiteRomanticaImg from '../assets/images/tema_casamento_noite_romantica_1797098534537.jpg';

import papiroClassicoAntigoImg from '../assets/images/papiro_classico_antigo_1797096191156.jpg';
import papiroModernoEditorialImg from '../assets/images/papiro_moderno_editorial_1797096188374.jpg';
import papiroExecutivoOuroImg from '../assets/images/papiro_executivo_ouro_1797096189794.jpg';
import papiroHorizontalPergaminhoImg from '../assets/images/papiro_horizontal_pergaminho_1797096190733.jpg';
import papiroVerticalPergaminhoImg from '../assets/images/papiro_vertical_pergaminho_1797096193580.jpg';
import papiroImperialSagradoImg from '../assets/images/papiro_imperial_sagrado_1797096192954.jpg';

import type { DesignBackdropId } from './designCopilotLogic';

export const DESIGN_BACKDROP_IMAGE_MAP: Partial<Record<DesignBackdropId, string>> = {
  // Themed Studio Photographs (12)
  tema_app_tech_neon: temaAppTechNeonImg,
  tema_app_clean_minimal: temaAppCleanMinimalImg,
  tema_evento_palco_cinema: temaEventoPalcoCinemaImg,
  tema_evento_gala_moderno: temaEventoGalaModernoImg,
  tema_livro_editorial_atelier: temaLivroEditorialAtelierImg,
  tema_livro_noturno_classico: temaLivroNoturnoClassicoImg,
  tema_campanha_impacto_studio: temaCampanhaImpactoStudioImg,
  tema_campanha_varejo_luxo: temaCampanhaVarejoLuxoImg,
  tema_festa_aniversario_glamour: temaFestaAniversarioGlamourImg,
  tema_festa_colorida_alegre: temaFestaColoridaAlegreImg,
  tema_casamento_floral_elegante: temaCasamentoFloralEleganteImg,
  tema_casamento_noite_romantica: temaCasamentoNoiteRomanticaImg,

  // Curated Papyrus Photographs (6)
  papiro_classico_antigo: papiroClassicoAntigoImg,
  papiro_moderno_editorial: papiroModernoEditorialImg,
  papiro_executivo_ouro: papiroExecutivoOuroImg,
  papiro_horizontal_pergaminho: papiroHorizontalPergaminhoImg,
  papiro_vertical_pergaminho: papiroVerticalPergaminhoImg,
  papiro_imperial_sagrado: papiroImperialSagradoImg,
};

export function getDesignBackdropImageUrl(id: DesignBackdropId | null | undefined): string | null {
  if (!id) return null;
  return DESIGN_BACKDROP_IMAGE_MAP[id] || null;
}
