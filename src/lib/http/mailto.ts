// The email a website owner can send to whoever looks after their website, with the install code.
// Kept outside the translated interface: it goes to a developer, and holds the code as plain text.
export function installCodeEmail(host: string, code: string): string {
  const body = [
    "Hi,", "",
    `Please add this line to the <head> of every page on ${host}, then publish the website:`, "",
    code, "",
    'It counts visits without cookies and adds a small "Message us" button for enquiries.', "",
    "Thank you!",
  ].join("\n");
  return `mailto:?subject=${encodeURIComponent(`Please add this code to ${host}`)}&body=${encodeURIComponent(body)}`;
}
