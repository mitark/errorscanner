import pkg from "lodash";
import { isMorning } from "../shared/utils.js";
const { isEqual } = pkg;

let sentServerNotFoundMessage = false; // Flag to track if server not found message has been sent already
let sentMalwareWarning = false;
let yesterdaysErrors = {}; // Object to store previous errors to detect new errors
let serversWithNewErrors = [];
let newErrorCountObject = {};

export function sendToSlack(servers, results) {
  console.log("Checking if Slack message should be sent...");

  // Go through all the reasons to send a Slack message

  // Send Slack-message every morning
  if (isMorning()) {
    for (const server of servers) {
      findServersWithNewErrors(server);
    }
    console.log("Sending morning message...");
    sendMorningMessage();
    console.log("Done sending morning message.");
    serversWithNewErrors = [];
  }

  var unreachableServers = [];
  var infectedServers = [];

  for (const server of servers) {
    // Check if servers have connection failure or malware found and add to respective array
    readConnectionFailure(server, unreachableServers);
    readMalwareScanResult(server, infectedServers);
  }

  var serverIsOutOfReach = unreachableServers.length > 0 ? true : false;
  var serverIsInfected = infectedServers.length > 0 ? true : false;

  // Send Slack-message when server is infected every 2 hours
  // Antivirus scan is run every 2 hours too
  if (serverIsInfected && !sentMalwareWarning) {
    console.log("Sending ClamAV alert message...");
    sendMalwareMessage(infectedServers);
    console.log("Done sending ClamAV alert message.");
    sentMalwareWarning = true;
    setTimeout(
      () => {
        sentMalwareWarning = false;
      },
      2 * 60 * 60 * 1000,
    );
  }

  // Send Slack-message when server is out of reach every 5 min
  if (serverIsOutOfReach && !sentServerNotFoundMessage) {
    console.log("Sending server not found message...");
    sendServerNotFoundMessage(unreachableServers);
    console.log("Done sending server not found message.");
    sentServerNotFoundMessage = true;
    setTimeout(
      () => {
        sentServerNotFoundMessage = false;
      },
      5 * 60 * 1000,
    );
  }
  console.log("No more messages to send.");

  function findServersWithNewErrors(server) {
    const errors = Object.values(results[server].relevantErrorsObject).flat();

    const newErrors = errors.filter(
      (error) => !yesterdaysErrors[server]?.some((e) => isEqual(error, e)),
    );

    if (newErrors.length > 0) {
      serversWithNewErrors.push(server);
    }
    newErrorCountObject[server] = newErrors.length;
    yesterdaysErrors[server] = errors;
  }

  function sendMorningMessage() {
    const fields = servers.map((server) => {
      if (server === "west" || server === "jateasemat") {
        return {
          type: "mrkdwn",
          text: `*${server}:*\n ${results[server].diskSpace.join("\n")}`,
        };
      } else {
        return {
          type: "mrkdwn",
          text: `*${server}:*\n ${results[server].diskSpace.join(
            "\n",
          )}\nRAM used/total: ${results[server].RAMinfo.used.used}/${
            results[server].RAMinfo.available.total
          } mB\nAvailable processors: ${
            results[server].RAMinfo.available.availableProcessors
          }`,
        };
      }
    });

    const now = new Date();
    const day = now.getDate();
    const month = now.getMonth() + 1;
    const hour = now.getHours();

    const serverLinkList = serversWithNewErrors.map(
      (server) =>
        `<http://10.0.0.14:10880/#${server}?Day=${day}&Month=${month}&Hour=${hour}|${server} (${newErrorCountObject[server]})>`,
    );

    fetch("https://hooks.slack.com/workplace_link", {
      method: "POST",
      body: JSON.stringify({
        blocks: [
          {
            type: "header",
            text: {
              type: "plain_text",
              text: "Huomenta! Tarkistin palvelimesi",
            },
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `${servers.join(", ")}`,
            },
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `Alla lista palvelimista, joilla esiintyi uusia ongelmia. Tutki ongelmia klikkaamalla nimeä. Suluissa näet jo tämän vuorokauden aikana ilmenneet ongelmat.\n${serverLinkList.join(
                ", ",
              )}`,
            },
          },
          /*{
            type: "section",
            text: {
              type: "mrkdwn",
              text: `Pidäthän silmällä muistivuodon riskiä palvelimen välimuistia kuvaavista indikaattoreista eli\nRAM used: <heap>/<nonHeap>/<used> ja RAM available: <processors>/<total>/<max>`,
            },
          },*/
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `*Palvelimien tilasta on käytetty:*`,
            },
          },
          {
            type: "section",
            fields: fields,
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: "Lisää tietoa erroreista ja tilasta <http://10.0.0.14:10880|nettisivulta>\nOhjeita löydät <http://10.0.0.31:10180/main/general-wiki/-/blob/master/howto/errorscanner-errorchecker.md?ref_type=heads|wikistä>",
            },
          },
        ],
      }),
    });
  }

  function readConnectionFailure(server, unreachableServers) {
    if (results[`${server}`].connectionSuccess === false) {
      unreachableServers.push(server);
    }
  }

  function readMalwareScanResult(server, infectedServers) {
    var malwareScanResult = results[server].malwareScanResult;
    if (malwareScanResult.includes("MALWARE FOUND")) {
      infectedServers.push(server);
    }
  }

  function sendMalwareMessage(infectedServers) {
    let text = `Check the situation immediately with ssh connection. ClamAV scanning logic can be found on the server's root crontab (sudo crontab -l)`;
    const fields = infectedServers.map((server) => {
      return {
        type: "mrkdwn",
        text: `*Clam AV log from ${server}:*\n ${results[server].malwareScanResult}\n\n`,
      };
    });
    fetch("https://hooks.slack.com/workplace_link", {
      method: "POST",
      body: JSON.stringify({
        blocks: [
          {
            type: "header",
            text: {
              type: "plain_text",
              text: ":rotating_light: CLAMAV FOUND MALWARE ON:",
            },
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `\n${infectedServers.join(", ")}`,
            },
          },
          {
            type: "section",
            fields: fields,
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: text,
            },
          },
        ],
      }),
    });
  }

  // Function to send server not found message to Slack
  function sendServerNotFoundMessage(unreachableServers) {
    const serverLinkList = unreachableServers.map((server) => {
      if (server === "jateasemat") {
        return `<https://jateasemat.fi|jateasemat.fi>`;
      } else {
        return `<https://${server}.protieto.com/kirjaudu|${server}.protieto.com>`;
      }
    });

    let text = `En onnistunut tekemään HTTP-pyyntöä palvelimelle vaikka yritin kolme kertaa.`;

    fetch("https://hooks.slack.com/workplace_link", {
      method: "POST",
      body: JSON.stringify({
        blocks: [
          {
            type: "header",
            text: {
              type: "plain_text",
              text: "En saanut palvelimeen yhteyttä:",
            },
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `\n${unreachableServers.join(", ")}`,
            },
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: text,
            },
          },
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `Kyseessä voi olla vain hetkellinen yhteyshäiriö. Tarkista sivulta ${serverLinkList.join(
                ", ",
              )} onko palvelin pystyssä. Jos en saa palvelimeen yhteyttä, muistutan pian uudelleen.`,
            },
          },
        ],
      }),
    });
  }
}
