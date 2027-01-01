# Visibility agent

Report: `content/visibility/REPORT.md`, and the summary of each "DiaAstro visibility" run on GitHub.

## Connect Google Search Console (one time)
1. console.cloud.google.com: create a project and enable the "Google Search Console API".
2. IAM & Admin > Service Accounts: create one, then Keys > Add key > JSON. The file downloads.
3. Search Console > Settings > Users and permissions > Add user: the service account's email, permission **Full**.
4. GitHub repository > Settings > Secrets and variables > Actions > New repository secret:
   name `GSC_KEY`, value = the whole content of the JSON file.
Never commit the file or paste it into a chat. Delete the downloaded copy afterwards.

## AI answer check
Uses `GEMINI_API_KEY`. Google Search grounding on Gemini 3 models needs billing enabled on the key's project.

## Google reviews and posts
The report holds a review request and a post to paste. To fill in your link: GitHub > Settings > Secrets and variables > Actions > Variables > New repository variable, name `REVIEW_LINK`.
