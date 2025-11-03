import type { DiscordEmbed } from '../webhooks.service';

interface PostEmbedInput {
  title: string;
  postUrl: string;
  imageUrl?: string;
}

/**
 * Plantilla de embed para anuncio de nuevo post.
 * Edita libremente colores, campos y estructura a tu gusto.
 */
export function buildPostEmbed({ title, postUrl, imageUrl }: PostEmbedInput): DiscordEmbed {
  const color = 0x3498db; // Azul (personalizable)

  const embed: DiscordEmbed = {
    title,
    description: `Nuevo posteo en el sitio web\n${postUrl}`,
    color,
    footer: {
      text: postUrl,
    },
    timestamp: new Date().toISOString(),
  };

  if (imageUrl) {
    embed.image = { url: imageUrl };
  }

  return embed;
}