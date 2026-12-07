param([string]$Peca = "arvore_arco")
# A chave e digitada escondida, vale so para esta execucao e e apagada em seguida.
$segura = Read-Host "Cole a chave do Gemini (fica escondida)" -AsSecureString
$ponteiro = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($segura)
try {
  $env:GEMINI_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ponteiro)
  node (Join-Path $PSScriptRoot "gerar_gemini.mjs") $Peca
} finally {
  Remove-Item Env:GEMINI_API_KEY -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ponteiro)
}
