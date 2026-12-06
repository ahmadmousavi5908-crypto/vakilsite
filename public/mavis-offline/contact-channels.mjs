let channelsRequest = null;

export function getPublicSocialChannels() {
  if (!channelsRequest) {
    channelsRequest = fetch("/api/social-links", {
      headers: { Accept: "application/json" },
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Public contact channels are unavailable.");
        const data = await response.json();
        if (!Array.isArray(data.channels)) throw new Error("Public contact channels have an invalid shape.");
        return data.channels;
      })
      .catch(() => {
        channelsRequest = null;
        return [];
      });
  }

  return channelsRequest;
}
