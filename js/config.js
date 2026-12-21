/* GuruPlan – admin settings (public values only; no secrets here).
   googleClientId: OAuth 2.0 «Web application» client ID from Google Cloud (Authorized JavaScript origin:
                   https://agniwill-lgtm.github.io). Scope used: drive.file only (GuruPlan sees only files it made).
                   Empty = Drive buttons hidden; the backup FILE (💾 / 📂) still works.
   msClientId:     Microsoft «App registration» (Application / client ID) – platform «Single-page application», redirect URI
                   https://agniwill-lgtm.github.io/guruplan.lk/ , accounts «any organizational directory and personal Microsoft accounts».
                   Permissions: User.Read, Files.ReadWrite.AppFolder, offline_access. Empty = Microsoft buttons say «விரைவில்».
   shareUrl:       Google Apps Script web-app URL (tools/share_endpoint.gs) that receives «📤 நூலகத்துக்குப் பகிர்».
                   Empty = the share button saves a file for the teacher to send by WhatsApp / email instead. */
var GPConfig = {
  googleClientId: '280571371449-5nj0ttg6si8jop9n2as2e6tdvg8q2213.apps.googleusercontent.com',
  msClientId: '',
  shareUrl: '',
  contact: '075 064 7358'
};
