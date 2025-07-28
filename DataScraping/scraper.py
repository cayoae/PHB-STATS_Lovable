import requests
from bs4 import BeautifulSoup
import sqlite3 as sql
import time
import datetime
import random
import re

# User Agent
headers = {
    'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36'
}

# URL base
url = f'https://fbref.com/en/comps/9/schedule/Premier-League-Scores-and-Fixtures'
r = requests.get(url, headers=headers)
site = BeautifulSoup(r.content,'html.parser')
links = []
string1 = '/en/matches'
string2 = 'Premier-League'

for link in site.findAll('a'):
    if string1 in str(link) and string2 in str(link):
        links.append(link)

import csv

with open('C:/Users/cayoa/Desktop/Cayo/prop-cash-app-PERSONAL/Data/Scrapping/Faster/links_Premier_2024-2025.csv', 'w', newline='') as file:
    writer = csv.writer(file)
    for link in links:
        writer.writerow([link.get('href')])

