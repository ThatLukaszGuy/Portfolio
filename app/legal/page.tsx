import React from 'react'
import { Footer } from '../../components/Layout/Footer'
import { Nav } from '../../components/Layout/Nav'
import { pageMeta } from '../../components/Layout/siteMeta'
import { Para, Section, Spacer, TextLink, TextPage } from '../../components/Layout/TextPage'
import {
  COPYRIGHT_ACT_URL, DATA_PROTECTION_ACT_URL, DATA_PROTECTION_ORDINANCE_URL, EMAIL, FULL_NAME, GOOGLE_PRIVACY_URL,
  HANDLE, MIT_LICENSE_URL, SITE_REPO_URL, TELECOMMUNICATIONS_ACT_URL, VERCEL_PRIVACY_URL,
} from '../../const'

export const viewport = {
  themeColor: '#141518',
}

export const metadata = pageMeta('/legal', 'Legal')

// What Swiss law asks a private site to tell its visitors: who is responsible and how to reach
// them, who receives which data, what for and in which countries (Data Protection Act, Art. 19),
// and what is stored in the visitor's browser, what for, and how to refuse it (Telecommunications
// Act, Art. 45c). Every sentence describes what the site really does, so it has to change with
// the site: another host, a form, statistics, or the two files no longer coming from Google.
// Under the line: who holds the copyright and what others may do (the footer's © leads there).
// "License" in README.md says the same, so change both together; the license itself is in LICENSE.
export default function legal() {
  return (
    <>
      <Nav />
      <TextPage title='Legal' lead='Legal and privacy information: who runs this site, what happens to your data when you visit it, and what you may do with its content.'>
        <Section title='Who runs this site'>
          <Para>This is the private, non-commercial website of {FULL_NAME}, who operates it from Switzerland and is responsible for it. If you have a question about this page or about your data, write to <TextLink href={`mailto:${EMAIL}`}>{EMAIL}</TextLink>.</Para>
        </Section>
        <Section title='Which laws apply'>
          <Para>Because this site is operated from Switzerland, Swiss law applies to it. The <TextLink href={DATA_PROTECTION_ACT_URL}>Federal Act on Data Protection</TextLink> and the <TextLink href={DATA_PROTECTION_ORDINANCE_URL}>Data Protection Ordinance</TextLink> cover the personal data that is processed when you open a page. Article 45c of the <TextLink href={TELECOMMUNICATIONS_ACT_URL}>Telecommunications Act</TextLink> covers what the site saves in your browser. In Switzerland, the <TextLink href={COPYRIGHT_ACT_URL}>Copyright Act</TextLink> protects the site&apos;s own content (see Copyright below).</Para>
        </Section>
        <Section title='Opening a page'>
          <Para>No analytics or ads have been added to this site, and it sets no cookies. Some technical data is still needed to show you a page.</Para>
          <Para>The site is hosted by Vercel. When you open a page, Vercel receives your IP address and technical details of the request, such as the address of the page and the type of your browser, so that the page can be delivered to you. Vercel may process this data in the USA and anywhere else in the world where it or its service providers operate. You can read how Vercel handles data in <TextLink href={VERCEL_PRIVACY_URL}>Vercel&apos;s privacy notice</TextLink>.</Para>
        </Section>
        <Section title='The 3D models'>
          <Para>Every page also loads two small files from Google (www.gstatic.com) that unpack the 3D models. When your browser loads them, Google receives your IP address, technical details of the request and the address of this site. Google may process this data in the USA and anywhere else in the world where it has servers. You can read how Google handles data in <TextLink href={GOOGLE_PRIVACY_URL}>Google&apos;s privacy policy</TextLink>.</Para>
        </Section>
        <Section title='Stored in your browser'>
          <Para>The site saves one entry in your browser&apos;s local storage, named “chakra-ui-color-mode”, with the value “light”. The software behind this site uses it to remember its own display setting, light or dark. It says nothing about you and is not sent anywhere. You can refuse it: in your browser settings, stop this site from saving data. The site works the same without it.</Para>
        </Section>
        <Spacer />
        <Section title='Copyright' id='copyright'>
          <Para>This site is open source under the <TextLink href={MIT_LICENSE_URL}>MIT License</TextLink>: if you want to do something with the <TextLink href={SITE_REPO_URL}>code</TextLink> or anything else {FULL_NAME} ({HANDLE}) made for it, go for it.</Para>
          <Para>The exception is the 3D models: they were made by others and are licensed under CC BY 4.0. Their authors are listed in the <TextLink href='/projects/this-site#credits'>credits</TextLink>.</Para>
        </Section>
      </TextPage>
      <Footer />
    </>
  )
}
