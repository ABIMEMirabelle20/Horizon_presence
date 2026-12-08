import { createElement, lazy } from 'react'
import { Outlet } from 'react-router-dom'
import ComingSoon from './ComingSoon.jsx'

/**
 * Chargement « sécurisé » des pages et mises en page des espaces enseignant, élève et parent.
 * Tant qu'un fichier est encore vide (espace en cours de développement), l'application reste fonctionnelle :
 * un message provisoire s'affiche à la place. Dès qu'un binôme y exporte son composant par défaut
 * (export default ...), il est affiché automatiquement, sans toucher à ce fichier ni à AppRoutes.jsx.
 */
export const lazyPage = (loader, title) =>
  lazy(() => loader().then((m) => (m.default ? m : { default: () => createElement(ComingSoon, { title }) })))

export const lazyLayout = (loader) =>
  lazy(() => loader().then((m) => (m.default ? m : { default: Outlet })))
