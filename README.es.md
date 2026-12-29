# Recap

Un plugin para [Orca](https://github.com/stablyai/orca) que hace que Claude cierre sus respuestas en el chat con un recap
breve: dónde quedó el trabajo y qué sigue.

[English](README.md)

> **Beta.** Es nuevo. [Reporta un problema](https://github.com/mfjramirezf/orca-recap/issues/new?template=problem.yml).

![Una respuesta que termina en un recap](media/cover.png)

- **Tres niveles**: una frase, dos frases o unas viñetas con el objetivo, lo hecho y lo pendiente.
- **Un botón en la barra inferior**: un clic cambia el nivel (`Rec.p` breve, `Recap` normal, `Recaap` detallado) y un doble
  clic lo enciende o lo apaga, también a mitad de una conversación. Viene apagado.
- **Solo cuando sirve**: lo llevan las respuestas que usaron herramientas o avanzaron una tarea. Una respuesta
  directa, o una con un formato exacto que pediste, no.
- **En tu idioma**: el recap sigue el de la conversación; el botón está en los 11 idiomas de Orca.

## Instalar

1. En Orca, abre Ajustes → Plugins, busca **Recap** e instálalo. O ejecuta `orca plugin install mfjramirezf/orca-recap`.
2. Haz doble clic en **Recap** en la barra inferior.

Rige desde tu próximo mensaje. Solo los chats que ya estaban abiertos cuando instalaste Recap pueden necesitar que los reabras.

Necesita [Node.js](https://nodejs.org) 18 o posterior y funciona con los chats de Claude en este equipo (no por SSH ni en WSL).
El botón usa el idioma de tu equipo; puedes elegir otro en los ajustes del plugin.

## Qué hace en tu equipo

- **Claude**: los plugins de Orca no pueden hablarle a Claude, así que al instalar Recap se agrega un pequeño plugin de
  Claude Code en `~/.claude/skills/orca-recap`. No hace nada hasta que enciendas el recap. No toca tus ajustes de Claude. Recap administra esa carpeta: lo que
  edites ahí se sobrescribe. En cada mensaje de un chat de Orca, ese
  plugin le dice a Claude que quieres el recap y de qué largo.
- **Tokens**: ese aviso y las líneas que Claude agrega a sus respuestas gastan tokens. Apagado, no gasta, salvo una frase que se lo avisa a los chats que lo llevaban.
- **Datos**: el interruptor, el nivel y qué chats llevan el recap (su identificador, por un mes) quedan en `~/.orca-recap`. El plugin no envía nada a ninguna parte.
- **Accesos**: `settings:own`, para guardar tus elecciones.

## Quitar

Desinstálalo desde Orca. Su plugin de Claude Code lo nota en tu siguiente mensaje en un
chat de Orca y se borra solo. Si lo instalaste desde una carpeta local que sigue en el disco, borra tú
`~/.claude/skills/orca-recap`.

## Si el recap no aparece

- El chat ya estaba abierto cuando instalaste Recap: reábrelo.
- Era una respuesta directa, sin herramientas: esas no llevan recap.
- Los hooks están desactivados (`disableAllHooks`) o restringidos por tu organización: Recap no puede evitarlo.
- Usas un `CLAUDE_CONFIG_DIR` propio, fuera de los perfiles de Orca: copia `~/.claude/skills/orca-recap` a su carpeta `skills`.
  Vuelve a copiarla después de cada actualización.
